import { CUSTOM_STRIP, PITCHES, ROLLS, notesFor } from './music.ts';
import type { Note } from './music.ts';

export type Input = 'cw' | 'ccw' | 'ok' | 'start' | 'back';
type Mode = 'play' | 'picker' | 'personal' | 'edit';
type Direction = -1 | 1;
export const FINALE_MS = 3000;

export interface State {
  mode: Mode;
  strip: number;
  step: number;
  picker: number;
  personalAction: 0 | 1;
  cell: number;
  custom: Note[];
  stamps: boolean[];
  auto: boolean;
  due: number;
  finaleAt: number;
  lastMove: number;
  direction: -1 | 0 | 1;
  audition: boolean;
  emptyHint: boolean;
  beforeEdit: { strip: number; step: number; direction: -1 | 0 | 1 } | null;
}

export interface Effects {
  changed: boolean;
  moved: boolean;
  note: Note;
  silence: boolean;
  save: boolean;
  exit: boolean;
}

function effects(): Effects {
  return { changed: false, moved: false, note: null, silence: false, save: false, exit: false };
}

export function createState(saved?: string | null): State {
  const s: State = {
    mode: 'play', strip: 0, step: -1, picker: 0, personalAction: 0, cell: 0,
    custom: [null, null, null, null, null, null, null, null], stamps: Array<boolean>(CUSTOM_STRIP).fill(false),
    auto: false, due: 0, finaleAt: -1, lastMove: -1, direction: 0,
    audition: false, emptyHint: false, beforeEdit: null,
  };
  if (!saved || saved.length > 384) return s;
  try {
    const data = JSON.parse(saved);
    if (!data || data.v !== 1) return s;
    // Recover either field independently if the other was damaged.
    if (Array.isArray(data.custom) && data.custom.length === s.custom.length &&
        data.custom.every((n: unknown) => n === null || (typeof n === 'number' && PITCHES.indexOf(n) >= 0))) {
      s.custom = data.custom;
    }
    if (Array.isArray(data.stamps) && (data.stamps.length === 3 || data.stamps.length === s.stamps.length) &&
        data.stamps.every((b: unknown) => typeof b === 'boolean')) {
      // The first three slots keep their catalogue order from 1.0.0.
      for (let i = 0; i < data.stamps.length; i++) s.stamps[i] = data.stamps[i];
    }
  } catch { /* Unusable saved state leaves a playable first roll. */ }
  return s;
}

export function serialize(s: State): string {
  return JSON.stringify({ v: 1, custom: s.custom, stamps: s.stamps });
}

function stop(s: State): void {
  s.auto = false;
  s.due = 0;
}

function resetRoll(s: State, strip: number): void {
  stop(s);
  s.strip = strip;
  s.step = -1;
  s.lastMove = -1;
  s.direction = 0;
  s.finaleAt = -1;
  s.emptyHint = false;
  s.audition = false;
}

function playable(s: State): boolean {
  return s.strip !== CUSTOM_STRIP || s.custom.some(n => n !== null);
}

function move(s: State, direction: Direction, count: number, now: number, e: Effects): void {
  if (!playable(s)) {
    s.emptyHint = true;
    e.changed = true;
    return;
  }
  if (direction < 0 && s.step <= 0) return;
  const notes = notesFor(s);
  const last = notes.length - 1;
  const crossesEnd = direction > 0 && count >= (s.step === last ? notes.length : last - s.step);
  if (crossesEnd && s.strip !== CUSTOM_STRIP && !s.stamps[s.strip]) {
    s.stamps[s.strip] = true;
    e.save = true;
  }
  // Firmware can deliver several detents in one input. Account for every
  // column without queuing a burst of old notes for the speaker.
  s.step = direction > 0 ? (s.step + count) % notes.length : Math.max(0, s.step - count);
  s.direction = direction;
  s.lastMove = now;
  s.finaleAt = direction > 0 && s.step === last ? now : -1;
  if (s.finaleAt >= 0) stop(s);
  e.changed = true;
  e.moved = true;
  e.note = notes[s.step];
}

function startAuto(s: State, now: number, e: Effects): void {
  move(s, 1, 1, now, e);
  if (!e.moved || s.finaleAt >= 0) return;
  s.auto = true;
  s.due = now + ROLLS[s.strip].tempo;
}

function turn(s: State, key: 'cw' | 'ccw', delta: number, now: number, e: Effects): void {
  const count = Math.floor(Math.abs(delta));
  if (!Number.isFinite(count) || count < 1) return;
  const sign = key === 'cw' ? 1 : -1;
  const offset = sign * count;
  switch (s.mode) {
    case 'play':
      e.changed = s.auto;
      stop(s);
      move(s, sign, count, now, e);
      return;
    case 'picker':
      s.picker = wrap(s.picker + offset, ROLLS.length);
      break;
    case 'personal':
      s.personalAction = wrap(s.personalAction + offset, 2) as 0 | 1;
      break;
    case 'edit':
      s.cell = wrap(s.cell + offset, s.custom.length);
      break;
  }
  e.changed = true;
}

function wrap(index: number, length: number): number {
  return ((index % length) + length) % length;
}

function enterMenu(s: State, mode: Mode, e: Effects): void {
  stop(s);
  s.mode = mode;
  s.audition = false;
  s.finaleAt = -1;
  s.lastMove = -1;
  s.emptyHint = false;
  e.changed = true;
  e.silence = true;
}

function editPersonal(s: State, e: Effects): void {
  // An audition temporarily uses the personal paper. Only selecting Play
  // loads it into the player, so Back can restore the earlier roll and detent.
  s.beforeEdit = { strip: s.strip, step: s.step, direction: s.direction };
  resetRoll(s, CUSTOM_STRIP);
  enterMenu(s, 'edit', e);
}

export function handleInput(s: State, key: Input, now: number, delta = 1): Effects {
  const e = effects();
  if (key === 'cw' || key === 'ccw') {
    turn(s, key, delta, now, e);
    return e;
  }
  if (key === 'back') {
    switch (s.mode) {
      case 'play':
        if (s.audition) enterMenu(s, 'edit', e);
        else { stop(s); e.silence = true; e.exit = true; }
        break;
      case 'edit':
        if (s.beforeEdit) {
          s.strip = s.beforeEdit.strip;
          s.step = playable(s) ? s.beforeEdit.step : -1;
          s.direction = s.beforeEdit.direction;
          s.beforeEdit = null;
        }
        s.personalAction = 1;
        enterMenu(s, 'personal', e);
        break;
      case 'personal':
        enterMenu(s, 'picker', e);
        break;
      case 'picker':
        enterMenu(s, 'play', e);
        break;
    }
    return e;
  }
  if (s.mode === 'play') {
    if (key === 'ok') {
      if (s.audition) enterMenu(s, 'edit', e);
      else if (!playable(s)) editPersonal(s, e);
      else { s.picker = s.strip; enterMenu(s, 'picker', e); }
    } else if (s.auto) {
      stop(s);
      e.silence = true;
      e.changed = true;
    } else {
      startAuto(s, now, e);
    }
  } else if (s.mode === 'edit') {
    if (key === 'ok') {
      const next = (PITCHES.indexOf(s.custom[s.cell]) + 1) % PITCHES.length;
      s.custom[s.cell] = PITCHES[next];
      s.emptyHint = false;
      s.lastMove = now;
      e.note = s.custom[s.cell];
      e.moved = true;
      e.silence = e.note === null;
      e.changed = true;
      e.save = true;
    } else if (playable(s)) {
      resetRoll(s, CUSTOM_STRIP);
      s.mode = 'play';
      s.audition = true;
      startAuto(s, now, e);
    } else {
      s.emptyHint = true;
      e.changed = true;
    }
  } else if (key === 'ok') {
    if (s.mode === 'picker' && s.picker === CUSTOM_STRIP) {
      s.personalAction = 0;
      enterMenu(s, 'personal', e);
    } else if (s.mode === 'personal' && s.personalAction === 1) {
      editPersonal(s, e);
    } else {
      resetRoll(s, s.mode === 'personal' ? CUSTOM_STRIP : s.picker);
      enterMenu(s, 'play', e);
    }
  }
  return e;
}

export function tick(s: State, now: number): Effects {
  const e = effects();
  if (s.auto && now >= s.due) {
    // A slow device gets one current pluck, never a pile of catch-up sounds.
    move(s, 1, 1, now, e);
    if (s.auto) s.due = now + ROLLS[s.strip].tempo;
  } else if (s.finaleAt >= 0 && now - s.finaleAt >= FINALE_MS) {
    s.finaleAt = -1;
    if (s.audition) enterMenu(s, 'edit', e);
    e.changed = true;
  }
  return e;
}
