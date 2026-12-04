// Instrumental excerpts transcribed for a punched paper strip. A blank column
// lets the previous tine decay. Numbers are MIDI pitches, shared with the sound assets.
export type Note = number | null;
export const CUSTOM_STRIP = 3;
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
  { name: 'Your Strip', title: 'YOUR STRIP', tempo: 310, notes: [] },
];

export function notesFor(state: { strip: number; custom: readonly Note[] }): readonly Note[] {
  return state.strip === CUSTOM_STRIP ? state.custom : ROLLS[state.strip].notes;
}
