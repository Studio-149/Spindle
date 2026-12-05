import type { device } from '@shared/device';
import { CUSTOM_STRIP, notesFor, type Note } from './music.ts';
import { FINALE_MS, type State } from './transport.ts';

type Elements = Parameters<typeof device.DisplayDraw>[0]['elements'];
type Element = Elements[number];
type Panel = 'front' | 'back';

// Packaged PNGs carry the engraved artwork. Only the moving punches, editor
// cells and meter need pixel data from the interpreter during a performance.
const CLEAR = '! XPM2\n1 1 1 1\n. c none\n.';
const PAPER_EDGE = ['#a4774d', '#988054', '#777c6a', '#799264', '#687da0', '#98676b', '#71998e'];
const PUNCH = [
  '. c none', 'i c #372821', 's c #467f79', 't c #c7ffea',
];
const GRAYS = ['. c none', 'd c #444444', 'w c #dddddd', 'h c #ffffff', 'b c #111111'];
const PITCH_GLYPHS: Record<number, string> = {
  0:  '000000111000000', // blank column
  60: '011100100100011', 62: '110101101101110', 64: '111100110100111',
  67: '011100101101011', 69: '010101111101101',
};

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
  const rows = sheet(64, 11);
  let low = 128, high = 0;
  for (const note of notes) {
    if (note !== null) {
      low = Math.min(note, low);
      high = Math.max(note, high);
    }
  }
  for (let i = Math.max(0, cursor - 3); i < notes.length && i <= cursor + 6; i++) {
    const note = notes[i];
    if (note === null) continue;
    const x = 25 + (i - cursor) * 6;
    // Round toward the bass so the opening E / D-sharp alternation punches
    // two distinct lanes even on a roll spanning more than an octave.
    const y = 3 + Math.ceil(5 * (high - note) / Math.max(1, high - low));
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

function editorCells(s: State): string {
  const rows = sheet(127,14);
  for (let i = 0; i < 8; i++) {
    const x = i * 16;
    const active = s.cell === i;
    const edge = active ? 'w' : 'd';
    const bar = edge.repeat(13);
    stroke(rows, x+1, 0, bar);
    stroke(rows, x+1, 13, bar);
    const inner = active ? 'w'.repeat(15) : 'd' + '.'.repeat(13) + 'd';
    for (let y = 1; y < 13; y++) stroke(rows,x,y,inner);
    const glyph = PITCH_GLYPHS[s.custom[i] ?? 0];
    for (let bit = 0; bit < glyph.length; bit++) {
      if (glyph[bit] === '1') stroke(rows,x + 5 + bit % 3,4 + Math.floor(bit / 3),active ? 'b' : 'w');
    }
    if (active) stroke(rows,x+5,10,'bbbbb');
  }
  return xpm(rows, GRAYS);
}

// Eight note windows fit a single line. The selected window is filled, so it
// remains distinguishable by shape as well as colour on the LED matrix.
function frontEditCells(s: State): string {
  const rows = sheet(72, 7);
  for (let cell = 0; cell < s.custom.length; cell++) {
    const x = cell * 9 + 1;
    const selected = cell === s.cell;
    const glyph = PITCH_GLYPHS[s.custom[cell] ?? 0];
    for (let y = 0; y < 7; y++) {
      if (selected) stroke(rows, x, y, y === 0 || y === 6 ? '.aaaaa.' : 'aaaaaaa');
      if (y < 1 || y > 5) continue;
      for (let col = 0; col < 3; col++) {
        if (glyph[(y - 1) * 3 + col] === '1') stroke(rows, x + 2 + col, y, selected ? 'i' : 'w');
      }
    }
  }
  return xpm(rows, ['. c none', 'a c #85dfd1', 'i c #112c2d', 'w c #ead2a9']);
}

function performanceHint(s: State): string {
  if (s.strip === CUSTOM_STRIP && !s.custom.some(n => n !== null)) return 'Empty / OK to edit';
  if (s.audition) return 'Listening / Back to edit';
  if (s.auto) return 'Auto / Start to pause';
  return s.step < 0 ? 'Turn to crank / OK rolls' : 'Start auto / OK rolls';
}

/** Complete, idempotent snapshots. The caller can batch both panels in one RPC. */
export function renderDisplay(s: State, now: number): { front: Elements; back: Elements } {
  const playing = s.mode === 'play';
  const editing = s.mode === 'edit';
  const strip = s.mode === 'picker' ? s.picker : s.mode === 'personal' ? CUSTOM_STRIP : s.strip;
  const notes = notesFor({ strip, custom: s.custom });
  const cursor = editing ? s.cell : playing ? s.step : -1;
  const strikeAge = now - s.lastMove;
  const struck = (playing || editing) && s.lastMove >= 0 && strikeAge >= 0 && strikeAge < 155 &&
    cursor >= 0 && notes[cursor] !== null;

  const age = s.finaleAt < 0 ? -1 : now - s.finaleAt;
  const finale = playing && age >= 0 && age < FINALE_MS;
  const pose = age < 250 ? 0 : age >= 700 && age < 1400 ? 2 : 1;
  const rolling = playing && s.step >= 0;
  let plate: string;
  if (rolling) plate = 'spool-' + strip;
  else if (s.mode === 'picker') plate = 'roll-card-' + strip;
  else if (s.mode === 'personal') plate = 'action-' + s.personalAction;
  else if (editing) plate = 'edit-strip';
  else if (strip === CUSTOM_STRIP && !notes.some(n => n !== null)) plate = 'blank-roll';
  else plate = 'ready-' + strip;
  const overlay = rolling ? punches(notes, cursor, strip, struck) : editing ? frontEditCells(s) : CLEAR;
  const front: Elements = [
    image('spool', plate, 'front', 0, 0, 0),
    bitmap('punches', overlay, 'front', editing ? 0 : 4, editing ? 1 : 2, 1),
    image('bird', finale ? 'bird-' + pose : 'clear', 'front', 47, 0, 2),
  ];

  let lid = 'lid-' + strip;
  if (finale) lid = 'finale-' + pose;
  else if (s.mode === 'picker') lid = 'picker-' + s.picker;
  else if (s.mode === 'personal') lid = 'personal-' + s.personalAction;
  else if (editing) lid = 'editor';

  const n = s.step + 1;
  let hint = ' ';
  if (playing && !finale) hint = performanceHint(s);
  if (editing) hint = s.emptyHint ? 'Add a pitch with OK' : 'Start to listen';
  const back: Elements = [
    image('lid', lid, 'back', 0, 0, 0),
    text('hint', hint, 74, editing ? 65 : 44, true),
    text('count', playing ? (n < 10 ? '0' : '') + n + '/' + (notes.length < 10 ? '0' : '') + notes.length : ' ', 10, 62),
    bitmap('meter', playing ? meter(n, notes.length) : CLEAR, 'back', 37, 64, 1),
    bitmap('stamps', playing ? stampMarks(s.stamps) : CLEAR, 'back', 107, 64, 1),
    bitmap('cells', editing ? editorCells(s) : CLEAR, 'back', 10, 40, 1),
  ];
  return { front, back };
}
