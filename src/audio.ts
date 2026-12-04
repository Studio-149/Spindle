type Pluck = { pitch: number; expires: number };

// An 850 ms tine can begin 100 ms after the request on a cold amplifier.
const MAX_RING_MS = 950;

/** The paper tracks every turn. The one speaker only needs the newest fresh pluck. */
export function createAudio(
  play: (pitch: number) => Promise<unknown>,
  stop: () => Promise<unknown>,
  now = () => Date.now(),
) {
  let queued: Pluck | undefined;
  let stopping = false;
  let activeUntil = 0;
  let worker: Promise<void> | undefined;
  let playing = false;

  async function drain() {
    while (stopping || queued) {
      if (stopping) {
        stopping = false;
        // Clear ownership before awaiting the request. Repeated menu/exit
        // actions can share this stop while the speaker is answering.
        activeUntil = 0;
        try { await stop(); } catch { /* Another app may already own the speaker. */ }
        continue;
      }
      const next = queued;
      queued = undefined;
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
        if (stopping || queued) return pump();
      });
    }
    return worker;
  }

  return {
    pluck(pitch: number) {
      queued = { pitch, expires: now() + 120 };
      void pump();
    },
    rest() { queued = undefined; },
    silence(): Promise<void> {
      queued = undefined;
      if (playing || now() < activeUntil) stopping = true;
      return stopping || worker ? pump() : Promise.resolve();
    },
  };
}
