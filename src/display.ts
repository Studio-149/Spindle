import type { device } from '@shared/device';
import { PITCH_RANGES, ROLLS, type Note } from './music.ts';
import { FINALE_MS, type State } from './transport.ts';

type Elements = Parameters<typeof device.DisplayDraw>[0]['elements'];
type Element = Elements[number];
type Panel = 'front' | 'back';

// Packaged PNGs carry the engraving. Only the moving punches and progress
// need pixel data from the interpreter during a performance.
const CLEAR = '! XPM2\n1 1 1 1\n. c none\n.';
const PAPER_EDGE = ['#99516d', '#9d743e', '#606f9d', '#618459', '#5d8195', '#ae4c43'];
const PUNCH = [
  '. c none', 'i c #372821', 's c #467f79', 't c #c7ffea',
];
const GRAYS = ['. c none', 'd c #444444', 'w c #dddddd', 'h c #ffffff', 'b c #111111'];
function image(id: string, name: string, display: Panel, x: number, y: number, z: number): Element {
  return { id, type: 'image', display, x, y, z_index: z, path: 'images/' + name + '.png' };
}

function bitmap(id: string, data: string, display: Panel, x: number, y: number, z: number): Element {
  return { id, type: 'xpmbitmap', display, x, y, z_index: z, data };
}

function text(id: string, value: string, x: number, y: number, centered = false): Element {
  return {
    id, type: 'text', display: 'back', text: value, x, y, font: 'small',
    color: '#ccccccff', align: centered ? 'top_mid' : 'top_left', z_index: 2,
  };
}

function sheet(w: number, h: number): string[] {
  return Array<string>(h).fill('.'.repeat(w));
}

function stroke(rows: string[], x: number, y: number, pixels: string): void {
  const row = rows[y];
  rows[y] = row.slice(0, x) + pixels + row.slice(x + pixels.length);
}

function xpm(rows: string[], colors: string[]): string {
  return '! XPM2\n' + rows[0].length + ' ' + rows.length + ' ' + colors.length +
    ' 1\n' + colors.join('\n') + '\n' + rows.join('\n');
}

function punches(notes: readonly Note[], cursor: number, strip: number, struck: boolean): string {
  // Local coordinates (0, 0) start at panel pixel (4, 2).
  const rows = sheet(52, 11);
  const { low, high } = PITCH_RANGES[strip];
  for (let i = Math.max(0, cursor - 3); i < notes.length && i <= cursor + 4; i++) {
    const note = notes[i];
    if (note === null) continue;
    const x = 25 + (i - cursor) * 6;
    // Keep neighboring E and D-sharp visibly separate on the opening roll.
    // The highest F in its answer stays at the upper edge of the paper.
    const top = strip === 0 ? 76 : high;
    const y = 3 + Math.ceil(5 * Math.max(0, top - note) / Math.max(1, top - low));
    const active = struck && i === cursor;
    stroke(rows, x, y, active ? 'tts' : 'iii');
    stroke(rows, x, y + 1, active ? 'sss' : 'iii');
    stroke(rows, x, y + 2, 'eee');
  }
  // Moving slot on the brass axle makes consecutive equal pitches visibly turn.
  const rotor = Math.max(0, cursor) % 4;
  stroke(rows, [1,2,1,0][rotor], [4,5,6,5][rotor], 's');
  if (struck) {
    stroke(rows, 1, 5, 't');
    for (let y = 0; y < 3; y++) stroke(rows, 26, y, 't');
  }
  return xpm(rows, PUNCH.concat('e c ' + PAPER_EDGE[strip]));
}

function meter(n: number, total: number): string {
  if (!n) return CLEAR;
  const rows = sheet(59,4);
  const marks = Math.ceil(n * 20 / total);
  for (let i = 0; i < marks; i++) {
    const accent = i % 4 === 0;
    for (let y = accent ? 0 : 1; y < 4; y++) stroke(rows, i * 3, y, accent ? 'hh' : 'ww');
  }
  return xpm(rows, GRAYS);
}

function stampMarks(stamps: readonly boolean[]): string {
  const shape = ['.....xx.', '....xx.x', 'x..xxx..', '.xxxx...', '..xx....', '..x.x...'];
  const rows = sheet(30, 12);
  for (let i = 0; i < stamps.length; i++) {
    const x = (i % 3) * 11;
    const y = Math.floor(i / 3) * 6;
    for (let r = 0; r < shape.length; r++) {
      stroke(rows, x, y + r, shape[r].replace(/x/g, stamps[i] ? 'w' : 'd'));
    }
    stroke(rows, x + 5, y + 1, stamps[i] ? 'h' : 'p');
  }
  return xpm(rows, GRAYS.concat('p c #666666'));
}

function performanceHint(s: State): string {
  if (s.auto) return s.step < 0 ? 'Ready / Start to cancel' : 'Auto / Start to pause';
  return s.step < 0 ? 'Turn to crank / OK rolls' : 'Start auto / OK rolls';
}

/** Complete, idempotent snapshots. The caller can batch both panels in one RPC. */
export function renderDisplay(s: State, now: number): { front: Elements; back: Elements } {
  const playing = s.mode === 'play';
  const strip = s.mode === 'picker' ? s.picker : s.strip;
  const notes = ROLLS[strip].notes;
  const cursor = playing ? s.step : -1;
  const strikeAge = now - s.lastMove;
  const struck = playing && s.lastMove >= 0 && strikeAge >= 0 && strikeAge < 155 &&
    cursor >= 0 && notes[cursor] !== null;

  const age = s.finaleAt < 0 ? -1 : now - s.finaleAt;
  const finale = playing && age >= 0 && age < FINALE_MS;
  const pose = age < 250 ? 0 : age >= 700 && age < 1400 ? 2 : 1;
  const browsing = s.mode === 'picker';
  const front: Elements = [
    image('spool', (browsing ? 'roll-card-' : 'spool-') + strip, 'front', 0, 0, 0),
    bitmap('punches', browsing ? CLEAR : punches(notes, cursor, strip, struck), 'front', 4, 2, 1),
    image('bird', finale ? 'bird-' + strip + '-' + pose : playing && s.auto && s.step < 0 ? 'ready-' + strip : 'clear', 'front', 47, 0, 2),
  ];

  let lid = 'lid-' + strip;
  if (finale) lid = 'finale-' + strip + '-' + pose;
  else if (s.mode === 'picker') lid = 'picker-' + s.picker;

  const n = s.step + 1;
  let hint = ' ';
  if (playing && !finale) hint = performanceHint(s);
  const back: Elements = [
    image('lid', lid, 'back', 0, 0, 0),
    text('hint', hint, 74, 44, true),
    text('count', playing ? (n < 10 ? '0' : '') + n + '/' + (notes.length < 10 ? '0' : '') + notes.length : ' ', 10, 62),
    bitmap('meter', playing ? meter(n, notes.length) : CLEAR, 'back', 45, 64, 1),
    bitmap('stamps', playing ? stampMarks(s.stamps) : CLEAR, 'back', 107, 64, 1),
  ];
  return { front, back };
}
