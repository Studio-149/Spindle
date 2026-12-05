// Instrumental excerpts transcribed for a punched paper strip. A blank column
// lets the previous tine decay. Numbers are MIDI pitches, shared with the sound assets.
export type Note = number | null;
export const PITCHES: readonly Note[] = [null, 60, 62, 64, 67, 69];
export const PITCH_NAMES = ['REST', 'C', 'D', 'E', 'G', 'A'];

interface Roll {
  name: string;
  title: string;
  /** Auto-play interval between adjacent columns, in milliseconds. */
  tempo: number;
  notes: readonly Note[];
}

export const ROLLS: readonly Roll[] = [
  {
    name: 'Für Elise', title: 'FÜR ELISE', tempo: 180,
    notes: [
      76, 75, 76, 75, 76, 71, 74, 72, 69, null, null,
      60, 64, 69, 71, null, null, 64, 68, 71, 72, null, null, 64,
      76, 75, 76, 75, 76, 71, 74, 72, 69, null, null,
      60, 64, 69, 71, null, null, 64, 72, 71, 69,
    ],
  },
  {
    name: 'Ode to Joy', title: 'ODE TO JOY', tempo: 192,
    notes: [
      76, null, 76, null, 77, null, 79, null,
      79, null, 77, null, 76, null, 74, null,
      72, null, 72, null, 74, null, 76, null,
      76, null, null, 74, 74,
    ],
  },
  {
    name: 'Brahms’s Lullaby', title: 'LULLABY', tempo: 208,
    notes: [
      76, 76, 79, null, null, null, 76, 76, 79, null, null, null,
      76, 79, 84, null, 83, null, 81, null, 81, null, 79,
    ],
  },
  {
    name: 'Greensleeves', title: 'GREENSLEEVES', tempo: 165,
    // Opening strain in A minor; blanks lengthen the sustained notes.
    notes: [
      69, 72, null, 74, 76, null, null, 77, 76, null, 74,
      71, null, null, 67, 69, null, 71, 72, null, null, 69,
      69, null, 68, 69, null, 71, 68, null, 64, 69,
    ],
  },
  {
    name: 'Frère Jacques', title: 'FRERE JACQUES', tempo: 155,
    notes: [
      72, null, 74, null, 76, null, 72, null,
      72, null, 74, null, 76, null, 72, null,
      76, null, 77, null, 79, null, null, null,
      76, null, 77, null, 79, null, null, null,
      79, 81, 79, 77, 76, null, 72, null,
      79, 81, 79, 77, 76, null, 72, null,
      72, null, 67, null, 72, null, null, null,
      72, null, 67, null, 72,
    ],
  },
  {
    name: 'Jingle Bells', title: 'JINGLE BELLS', tempo: 145,
    // Opening half of the traditional chorus, transposed to C.
    notes: [
      76, null, 76, null, 76, null, null, null,
      76, null, 76, null, 76, null, null, null,
      76, null, 79, null, 72, null, 74, null, 76, null, null, null,
      77, null, 77, null, 77, null, 77, null,
      77, null, 76, null, 76, null, 76, 76,
      76, null, 74, null, 74, null, 76, null, 74, null, 79,
    ],
  },
  { name: 'Your Strip', title: 'YOUR STRIP', tempo: 310, notes: [] },
];

// The editable roll follows the built-in collection and never earns a stamp.
export const CUSTOM_STRIP = ROLLS.length - 1;

export function notesFor(state: { strip: number; custom: readonly Note[] }): readonly Note[] {
  return state.strip === CUSTOM_STRIP ? state.custom : ROLLS[state.strip].notes;
}
