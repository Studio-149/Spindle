import { device } from '@shared/device';
import manifest from './appmeta/manifest.json';
import { createAudio } from './audio.ts';
import { renderDisplay } from './display.ts';
import { createState, FINALE_MS, handleInput, serialize, tick, type Effects } from './transport.ts';

const SAVE_KEY = 'spindle.v1';
const AUTO_REDRAW_MS = 280;

function main() {
  let saved: string | null = null;
  try { saved = localStorage.getItem(SAVE_KEY); } catch { /* Start with fresh paper. */ }
  const state = createState(saved);
  let savePending = state.retiredStripInSave;
  function save() {
    if (!savePending) return;
    try {
      localStorage.setItem(SAVE_KEY, serialize(state));
      savePending = false;
    } catch { /* Keep the stamps in memory and retry on the next input or exit. */ }
  }

  save();

  const audio = createAudio(
    pitch => device.AudioPlay({ application_name: manifest.id, path: 'sounds/tine-' + pitch + '.snd' }, { timeout: 550 }),
    () => device.AudioStop({ timeout: 550 }),
  );
  let audible: boolean | undefined;
  let firstPluck: { pitch: number; until: number } | undefined;
  void device.AppsSettingsGet({ app_id: manifest.id }, { timeout: 700 }).then(
    cfg => {
      audible = cfg.values?.sound !== false;
      if (!done && audible && firstPluck && Date.now() <= firstPluck.until) audio.pluck(firstPluck.pitch);
      firstPluck = undefined;
    },
    () => { audible = false; firstPluck = undefined; },
  );

  let done = false;
  let dirty = true;
  let drawing: Promise<void> | undefined;
  let retryAt = 0;
  let shown: Record<string, string> = {};
  let timer: number | undefined;
  let wakeAt = Infinity;
  let autoPaintNotBefore = 0;

  async function draw() {
    const frame = renderDisplay(state, Date.now());
    const next: Record<string, string> = {};
    const changes = frame.front.concat(frame.back).filter(element => {
      const id = element.display + '/' + element.id;
      const value = JSON.stringify(element);
      next[id] = value;
      return shown[id] !== value;
    });
    if (changes.length) {
      await device.DisplayDraw({ application_name: manifest.id, priority: 50, elements: changes }, { timeout: 1200 });
      shown = next;
    }
  }

  function paint() {
    const now = Date.now();
    const autoMotion = state.auto && state.step >= 0;
    if (done || drawing || !dirty || now < retryAt || (autoMotion && now < autoPaintNotBefore)) return;
    if (autoMotion) autoPaintNotBefore = now + AUTO_REDRAW_MS;
    dirty = false;
    drawing = draw().then(() => { retryAt = 0; }, () => {
      if (!retryAt) console.error('Spindle display unavailable; retrying.');
      shown = {};
      dirty = true;
      retryAt = Date.now() + 350;
    }).then(() => {
      drawing = undefined;
      if (!done) { paint(); schedule(); }
    });
  }

  function schedule() {
    if (done) return;
    const now = Date.now();
    const deadlines: number[] = [];
    if (state.auto) deadlines.push(state.due);
    if (retryAt > now) deadlines.push(retryAt);
    if (state.finaleAt >= 0) {
      deadlines.push(state.finaleAt + FINALE_MS);
      for (const offset of [250, 700, 1400]) {
        if (state.finaleAt + offset > now) deadlines.push(state.finaleAt + offset);
      }
    }
    // Auto already refreshes the glow at the next column. Do not send a
    // nearly identical display RPC right before each scheduled note.
    if (!state.auto && state.lastMove >= 0 && state.lastMove + 155 > now) deadlines.push(state.lastMove + 155);
    const next = Math.min(...deadlines);
    // A delayed render may finish after a strike's deadline but before its timer
    // runs. Keep that pending wake so a stationary roll always loses its glow.
    if (next >= wakeAt) return;
    if (timer !== undefined) clearTimeout(timer);
    wakeAt = next;
    timer = setTimeout(() => {
      wakeAt = Infinity;
      timer = undefined;
      dirty = true;
      const leadingIn = state.auto && state.step < 0;
      const result = tick(state, Date.now());
      if (leadingIn && result.moved) autoPaintNotBefore = 0;
      apply(result);
    }, Math.max(1, next - now));
  }

  function apply(effect: Effects) {
    if (effect.save) savePending = true;
    save();
    if (effect.exit) {
      done = true;
      if (timer !== undefined) clearTimeout(timer);
      void Promise.all([audio.silence(), drawing]).then(() => setTimeout(detach, 0));
      return;
    }
    if (effect.silence) {
      firstPluck = undefined;
      void audio.silence();
    }
    if (effect.note !== null) {
      if (audible) audio.pluck(effect.note);
      else if (audible === undefined) firstPluck = { pitch: effect.note, until: Date.now() + 120 };
    } else if (effect.moved) {
      firstPluck = undefined;
      audio.discardPending();
    }
    dirty = dirty || effect.changed;
    schedule();
    paint();
  }

  const detach = listen('input', event => {
    if (done) return;
    const now = Date.now();
    autoPaintNotBefore = 0;
    if (event.key === 'encoder') {
      const direction = event.delta > 0 ? 1 : -1;
      const listening = state.mode === 'play';
      const previous = state.direction;
      const wasAuto = state.auto;
      const effect = handleInput(state, direction > 0 ? 'cw' : 'ccw', now, event.delta);
      if (listening && (effect.moved || effect.changed) && (wasAuto || (previous !== 0 && previous !== direction))) {
        // A reversal must not play an old forward note after it.
        firstPluck = undefined;
        audio.discardPending();
      }
      apply(effect);
    } else if (event.action === 'short') {
      apply(handleInput(state, event.key, now));
    }
  });
  paint();
}

main();
