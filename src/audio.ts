type Pluck = { pitch: number; expires: number };

// An 850 ms tine can begin 100 ms after the request on a cold amplifier.
const MAX_RING_MS = 950;

const FRESH_PLUCK_MS = 120;
// Two waiting notes absorb a short acknowledgement stall without building an
// audible backlog. At high speed, keep the most recent punched columns.
const MAX_WAITING = 2;

/** Track every column visually and preserve the order of fresh audible plucks. */
export function createAudio(
  play: (pitch: number) => Promise<unknown>,
  stop: () => Promise<unknown>,
  now = () => Date.now(),
) {
  const queued: Pluck[] = [];
  let stopping = false;
  let activeUntil = 0;
  let worker: Promise<void> | undefined;
  let playing = false;

  async function drain() {
    while (stopping || queued.length) {
      if (stopping) {
        stopping = false;
        // Clear ownership before awaiting the request. Repeated menu/exit
        // actions can share this stop while the speaker is answering.
        activeUntil = 0;
        try { await stop(); } catch { /* Another app may already own the speaker. */ }
        continue;
      }
      const next = queued.shift();
      if (!next || now() > next.expires) continue;
      playing = true;
      try {
        await play(next.pitch);
        activeUntil = now() + MAX_RING_MS;
      } catch { /* Keep the wheel responsive if audio is unavailable. */ }
      playing = false;
    }
  }

  function pump(): Promise<void> {
    if (!worker) {
      worker = drain().then(() => {
        worker = undefined;
        if (stopping || queued.length) return pump();
      });
    }
    return worker;
  }

  return {
    pluck(pitch: number) {
      const time = now();
      while (queued.length && (queued[0].expires < time || queued.length >= MAX_WAITING)) queued.shift();
      queued.push({ pitch, expires: time + FRESH_PLUCK_MS });
      void pump();
    },
    discardPending() { queued.length = 0; },
    silence(): Promise<void> {
      queued.length = 0;
      if (playing || now() < activeUntil) stopping = true;
      return stopping || worker ? pump() : Promise.resolve();
    },
  };
}

/** Honor the native mute setting even when reading it is briefly unavailable. */
export function withSoundSetting(
  voice: ReturnType<typeof createAudio>,
  readEnabled: () => Promise<boolean>,
  now = () => Date.now(),
) {
  let enabled: boolean | undefined;
  let reading = false;
  let retryAt = 0;
  let retryDelay = 250;
  let pending: Pluck | undefined;

  async function readSetting() {
    if (reading || now() < retryAt) return;
    reading = true;
    try {
      enabled = await readEnabled();
      if (enabled && pending && now() <= pending.expires) voice.pluck(pending.pitch);
    } catch {
      // Retry only when someone plays a note. Leave an idle instrument asleep.
      retryAt = now() + retryDelay;
      retryDelay = Math.min(4000, retryDelay * 2);
    } finally {
      reading = false;
      pending = undefined;
    }
  }
  void readSetting();

  return {
    pluck(pitch: number) {
      if (enabled === true) voice.pluck(pitch);
      else if (enabled === undefined) {
        pending = { pitch, expires: now() + FRESH_PLUCK_MS };
        void readSetting();
      }
    },
    discardPending() {
      pending = undefined;
      voice.discardPending();
    },
    silence() {
      pending = undefined;
      return voice.silence();
    },
  };
}
