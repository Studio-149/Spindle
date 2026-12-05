// Instrumental excerpts transcribed for a punched paper strip. A blank column
// lets the previous tine decay. Numbers are MIDI pitches, shared with the sound assets.
export type Note = number | null;
// Keep recognizing existing private save data even though the editor is retired.
export const LEGACY_PITCHES: readonly Note[] = [null, 60, 62, 64, 67, 69];

interface Roll {
  name: string;
  title: string;
  /** Auto-play interval between adjacent columns, in milliseconds. */
  tempo: number;
  notes: readonly Note[];
}

const jacques: readonly Note[] = [
  72, null, 74, null, 76, null, 72, null,
  72, null, 74, null, 76, null, 72, null,
  76, null, 77, null, 79, null, null, null,
  76, null, 77, null, 79, null, null, null,
  79, 81, 79, 77, 76, null, 72, null,
  79, 81, 79, 77, 76, null, 72, null,
  72, null, 67, null, 72, null, null, null,
  72, null, 67, null, 72, null, null, null,
];

export const ROLLS: readonly Roll[] = [
  {
    name: 'Für Elise', title: 'FÜR ELISE', tempo: 180,
    notes: [
      76, 75, 76, 75, 76, 71, 74, 72, 69, null, null,
      60, 64, 69, 71, null, null, 64, 68, 71, 72, null, null, 64,
      76, 75, 76, 75, 76, 71, 74, 72, 69, null, null,
      60, 64, 69, 71, null, null, 64, 72, 71, 69, null, null,
      // Brighter answering phrase, then return to the opening theme.
      71, 72, 74, 76, 67, 77, 76, 74, 65, 76, 74, 72,
      64, 74, 72, 71, 64, 76, null, 76, null, 76, 75, 76,
      75, 76, 71, 74, 72, 69, null, null,
      60, 64, 69, 71, null, null, 64, 72, 71, 69, null, null, null,
    ],
  },
  {
    name: 'Ode to Joy', title: 'ODE TO JOY', tempo: 192,
    notes: [
      76, null, 76, null, 77, null, 79, null,
      79, null, 77, null, 76, null, 74, null,
      72, null, 72, null, 74, null, 76, null,
      76, null, null, 74, 74, null, null, null,
      76, null, 76, null, 77, null, 79, null,
      79, null, 77, null, 76, null, 74, null,
      72, null, 72, null, 74, null, 76, null,
      74, null, null, 72, 72, null, null, null,
      74, null, 74, null, 76, null, 72, null,
      74, null, 76, 77, 76, null, 72, null,
      74, null, 76, 77, 76, null, 74, null,
      72, null, 74, null, 67, null, null, null,
      76, null, 76, null, 77, null, 79, null,
      79, null, 77, null, 76, null, 74, null,
      72, null, 72, null, 74, null, 76, null,
      74, null, null, 72, 72, null, null, null,
    ],
  },
  {
    name: 'Brahms’s Lullaby', title: 'LULLABY', tempo: 208,
    notes: [
      76, 76, 79, null, null, null, 76, 76, 79, null, null, null,
      76, 79, 84, null, 83, null, 81, null, 81, null, 79, null,
      74, 76, 77, null, 74, null, 74, 76, 77, null, null, null,
      74, 77, 83, null, 81, null, 79, null, 83, null, 84, null, null, null,
      // A low pickup sets off the more expansive closing strain.
      60, null, null, 72, 72, 84, null, null, 81, 77, 79, null, null,
      76, 72, 77, null, 79, null, 81, null, 79, null, 76, null, null,
      60, null, null, 72, 72, 84, null, null, 81, 77, 79, null, null,
      76, 72, 77, null, 76, null, 74, null, 72, null, null, null,
    ],
  },
  {
    name: 'Greensleeves', title: 'GREENSLEEVES', tempo: 165,
    // Opening strain in A minor; blanks lengthen the sustained notes.
    notes: [
      69, 72, null, 74, 76, null, null, 77, 76, null, 74,
      71, null, null, 67, 69, null, 71, 72, null, null, 69,
      69, null, 68, 69, null, 71, 68, null, 64, 69, null, null,
      // The contrasting high refrain and its resolving answer.
      79, null, null, 79, 77, null, 76, 74, null, null, 71, 67,
      69, null, 71, 72, null, null, 69, 69, null, 68, 69, null, 71, 68, null, null,
      79, null, null, 79, 77, null, 76, 74, null, null, 71, 67,
      69, null, 71, 72, null, null, 69, 68, null, 67, 68, null, 69, null, null,
    ],
  },
  {
    name: 'Frère Jacques', title: 'FRERE JACQUES', tempo: 155,
    // Second pass drops an octave, like the answering bells of a round.
    notes: [...jacques, ...jacques.map(n => n === null ? null : n - 12)],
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
      76, null, 74, null, 74, null, 76, null, 74, null, 79, null, null, null,
      76, null, 76, null, 76, null, null, null,
      76, null, 76, null, 76, null, null, null,
      76, null, 79, null, 72, null, 74, null, 76, null, null, null,
      77, null, 77, null, 77, null, 77, null,
      77, null, 76, null, 76, null, 76, 76,
      79, null, 79, null, 77, null, 74, null, 72, null, null, null,
    ],
  },
];

// Compute each roll’s pitch lanes once. Display work stays bounded to the
// visible window, regardless of how much music is on the roll.
export const PITCH_RANGES = ROLLS.map(({ notes }) => {
  let low = 127, high = 0;
  for (const note of notes) {
    if (note === null) continue;
    if (note < low) low = note;
    if (note > high) high = note;
  }
  return { low, high };
});
