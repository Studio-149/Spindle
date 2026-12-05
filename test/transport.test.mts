import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { CUSTOM_STRIP, PITCHES, ROLLS, notesFor } from '../src/music.ts';
import { FINALE_MS, createState, handleInput, serialize, tick } from '../src/transport.ts';
import type { State } from '../src/transport.ts';

function pick(s: State, strip: number) {
  handleInput(s, 'ok', 5);
  const turns = (strip - s.picker + ROLLS.length) % ROLLS.length;
  if (turns) handleInput(s, 'cw', 10, turns);
  handleInput(s, 'ok', 15);
}

function edit(s: State) {
  pick(s, CUSTOM_STRIP);
  handleInput(s, 'cw', 20);
  handleInput(s, 'ok', 25);
  assert.equal(s.mode, 'edit');
}

test('the three paper rolls retain their original lengths and opening phrases', () => {
  assert.deepEqual(ROLLS.slice(0, 3).map(r => r.notes.length), [45, 29, 23]);
  assert.deepEqual(ROLLS[0].notes.slice(0, 5), [76, 75, 76, 75, 76]);
  assert.deepEqual(ROLLS[1].notes.slice(0, 8), [76, null, 76, null, 77, null, 79, null]);
  assert.deepEqual(ROLLS[2].notes.slice(0, 6), [76, 76, 79, null, null, null]);
});

test('each detent visits a column; reversing retraces the same notes and holds at the beginning', () => {
  const s = createState();
  assert.equal(s.step, -1);
  assert.equal(handleInput(s, 'ccw', 0).moved, false);
  const heard = [1, 2, 3, 4, 5].map(t => handleInput(s, 'cw', t).note);
  assert.deepEqual(heard, [76, 75, 76, 75, 76]);
  assert.equal(handleInput(s, 'ccw', 10).note, 75);
  assert.equal(s.direction, -1);
  assert.equal(handleInput(s, 'ccw', 11, 15).note, 76);
  assert.equal(s.step, 0);
  assert.equal(handleInput(s, 'ccw', 12).moved, false);
  assert.equal(handleInput(s, 'cw', 13).note, 75);
});

test('batched wheel input advances all detents but exposes only the last column to the speaker', () => {
  const s = createState();
  let result = handleInput(s, 'cw', 100, 9);
  assert.equal(s.step, 8);
  assert.equal(result.note, 69);
  result = handleInput(s, 'cw', 101, 2);
  assert.equal(s.step, 10);
  assert.equal(result.moved, true);
  assert.equal(result.note, null);
  assert.equal(result.silence, false);
  assert.equal(handleInput(s, 'cw', 102, NaN).moved, false);
  assert.equal(handleInput(s, 'cw', 103, 0).moved, false);
  assert.equal(handleInput(s, 'cw', 104, Infinity).moved, false);
  assert.equal(s.step, 10);
});

test('a fast turn across the join earns one stamp and matches individual detents in either direction', () => {
  for (const start of [0, 1, 43, 44, 45]) {
    for (const distance of [1, 3, 45, 91]) {
      for (const key of ['cw', 'ccw'] as const) {
        const batch = createState(), single = createState();
        for (const s of [batch, single]) handleInput(s, 'cw', 0, start);
        const e = handleInput(batch, key, 20, distance);
        let expectedSave = false;
        for (let i = 0; i < distance; i++) {
          const next = handleInput(single, key, 20);
          expectedSave ||= next.save;
        }
        assert.deepEqual(batch, single);
        assert.equal(e.save, expectedSave);
      }
    }
  }
});

test('auto starts on a pluck, plays at the roll tempo, pauses, and yields to a wheel detent', () => {
  const s = createState();
  const start = handleInput(s, 'start', 100);
  assert.equal(start.note, 76);
  assert.equal(s.auto, true);
  assert.equal(s.due, 280);
  assert.equal(tick(s, 279).changed, false);
  assert.equal(tick(s, 280).note, 75);
  assert.equal(tick(s, 1000).note, 76);
  assert.equal(s.step, 2);
  assert.equal(s.due, 1180);
  assert.equal(handleInput(s, 'ccw', 1050).note, 75);
  assert.equal(s.auto, false);
  assert.equal(tick(s, 2000).changed, false);
  assert.equal(handleInput(s, 'start', 2100).note, 76);
  assert.equal(handleInput(s, 'start', 2101).silence, true);
  assert.equal(s.auto, false);
  assert.equal(s.due, 0);
});

test('each classical completion awards its own stamp, bows for three seconds, and replays', () => {
  const s = createState();
  for (let strip = 0; strip < CUSTOM_STRIP; strip++) {
    pick(s, strip);
    const roll = ROLLS[strip];
    handleInput(s, 'start', 100);
    let final;
    for (let i = 1; i < roll.notes.length; i++) final = tick(s, 100 + roll.tempo * i);
    assert.equal(final?.save, true);
    assert.equal(s.auto, false);
    const finished = s.finaleAt;
    assert.ok(finished > 100);
    assert.equal(tick(s, finished + FINALE_MS - 1).changed, false);
    assert.equal(tick(s, finished + FINALE_MS).changed, true);
    assert.equal(s.finaleAt, -1);
    assert.equal(handleInput(s, 'cw', finished + FINALE_MS + 1).note, roll.notes[0]);
    assert.equal(s.step, 0);
    assert.equal(handleInput(s, 'cw', finished + FINALE_MS + 2, roll.notes.length - 1).save, false);
  }
  assert.deepEqual(s.stamps, [true, true, true, true, true, true]);
  assert.deepEqual(createState(serialize(s)).stamps, s.stamps);
});

test('the picker wraps, Back preserves the old position, and a confirmed roll starts before its first hole', () => {
  const s = createState();
  handleInput(s, 'start', 0);
  assert.equal(handleInput(s, 'ok', 1).silence, true);
  assert.equal(s.mode, 'picker');
  assert.equal(s.auto, false);
  handleInput(s, 'ccw', 2);
  assert.equal(s.picker, CUSTOM_STRIP);
  handleInput(s, 'back', 3);
  assert.equal(s.mode, 'play');
  assert.equal(s.step, 0);
  pick(s, 2);
  assert.equal(s.strip, 2);
  assert.equal(s.step, -1);
  assert.equal(handleInput(s, 'back', 30).exit, true);
});

test('the personal roll supports all five pitches and rests, wraps its cursor, and saves only completed edits', () => {
  const s = createState();
  edit(s);
  for (const expected of [...PITCHES.slice(1), null]) {
    const e = handleInput(s, 'ok', 30);
    assert.equal(s.custom[0], expected);
    assert.equal(e.note, expected);
    assert.equal(e.silence, expected === null);
    assert.equal(e.save, true);
  }
  assert.equal(handleInput(s, 'ccw', 31).save, false);
  assert.equal(s.cell, 7);
  handleInput(s, 'ok', 32);
  handleInput(s, 'cw', 33);
  assert.equal(s.cell, 0);
  handleInput(s, 'ok', 34);
  const relaunched = createState(serialize(s));
  assert.deepEqual(relaunched.custom, [60,null,null,null,null,null,null,60]);
  assert.equal(relaunched.mode, 'play');
  assert.equal(relaunched.strip, 0);
  assert.equal(notesFor(s), s.custom);
});

test('Start auditions from column one, bows without a stamp, then returns to the selected edit cell', () => {
  const s = createState();
  edit(s);
  handleInput(s, 'cw', 26, 3);
  handleInput(s, 'ok', 27);
  const preview = handleInput(s, 'start', 35);
  assert.equal(s.audition, true);
  assert.equal(s.step, 0);
  assert.equal(preview.moved, true);
  assert.equal(preview.note, null);
  assert.equal(s.due, 35 + ROLLS[CUSTOM_STRIP].tempo);
  for (let i = 1; i < 8; i++) {
    const e = tick(s, s.due);
    assert.equal(e.note, i === 3 ? 60 : null);
    assert.equal(e.save, false);
  }
  assert.deepEqual(s.stamps, [false, false, false, false, false, false]);
  assert.equal(s.auto, false);
  tick(s, s.finaleAt + FINALE_MS);
  assert.equal(s.mode, 'edit');
  assert.equal(s.audition, false);
  assert.equal(s.cell, 3);
  handleInput(s, 'start', 10000);
  assert.equal(handleInput(s, 'back', 10001).exit, false);
  assert.equal(s.mode, 'edit');
  handleInput(s, 'back', 10002);
  assert.equal(s.mode, 'personal');
  assert.equal(s.personalAction, 1);
  handleInput(s, 'back', 10003);
  assert.equal(s.mode, 'picker');
});

test('an empty personal roll offers a hint and never starts a silent performance', () => {
  const s = createState();
  pick(s, CUSTOM_STRIP);
  handleInput(s, 'ok', 16);
  assert.equal(s.mode, 'play');
  assert.equal(handleInput(s, 'cw', 30).moved, false);
  assert.equal(s.emptyHint, true);
  assert.equal(handleInput(s, 'start', 31).moved, false);
  assert.equal(s.auto, false);
  assert.equal(s.step, -1);
  handleInput(s, 'ok', 31);
  assert.equal(s.mode, 'edit');
  assert.equal(handleInput(s, 'start', 32).changed, true);
  assert.equal(s.mode, 'edit');
  assert.equal(s.emptyHint, true);
  handleInput(s, 'ok', 33);
  assert.equal(s.emptyHint, false);
});

test('local state is bounded, versioned, and recovers valid fields independently', () => {
  const regular = createState();
  for (const input of [undefined, null, '', 'null', '[1]', '{', '{"v":2}', 'a'.repeat(385)]) {
    assert.deepEqual(createState(input), regular);
  }
  const validCustom = [60, null, 62, 64, 67, 69, null, 60];
  const legacyStamps = [false, true, true];
  const validStamps = [...legacyStamps, false, false, false];
  assert.deepEqual(createState(JSON.stringify({v:1,custom:validCustom,stamps:[1,0,1]})).custom, validCustom);
  assert.deepEqual(createState(JSON.stringify({v:1,custom:validCustom,stamps:[1,0,1]})).stamps, regular.stamps);
  for (const corrupt of [[70,...validCustom.slice(1)], [60], Array(8).fill('60')]) {
    const recovered = createState(JSON.stringify({v:1, custom:corrupt, stamps:legacyStamps}));
    assert.deepEqual(recovered.custom, regular.custom);
    assert.deepEqual(recovered.stamps, validStamps);
  }
  const recovered = createState(JSON.stringify({v:1, custom:validCustom, stamps:legacyStamps, auto:true, mode:'edit'}));
  assert.equal(recovered.auto, false);
  assert.equal(recovered.mode, 'play');
  assert.deepEqual(JSON.parse(serialize(recovered)), {v:1,custom:validCustom,stamps:validStamps});
});

test('all three new rolls play distinct opening phrases using only packaged tines', () => {
  const opening = [
    [69, 72, null, 74, 76],
    [72, null, 74, null, 76],
    [76, null, 76, null, 76],
  ];
  for (const roll of ROLLS.slice(0, CUSTOM_STRIP)) {
    for (const pitch of new Set(roll.notes)) {
      if (pitch !== null) assert.ok(existsSync(new URL('../src/resources/sounds/tine-' + pitch + '.snd', import.meta.url)), roll.name);
    }
  }
  for (const [i, expected] of opening.entries()) {
    const s = createState();
    pick(s, i + 3);
    const actual = expected.map((_, n) => handleInput(s, 'cw', 100 + n * 180).note);
    assert.deepEqual(actual, expected);
    assert.equal(handleInput(s, 'ccw', 1500).note, expected[expected.length - 2]);
  }
});

test('backing out of the workshop restores the playing roll and detent, including after an audition', () => {
  for (const audition of ['none', 'back', 'finish']) {
    const s = createState();
    pick(s, 1);
    handleInput(s, 'cw', 21, 5);
    handleInput(s, 'ccw', 22);
    const expected = { strip: s.strip, step: s.step, direction: s.direction };
    edit(s);
    handleInput(s, 'ok', 30);
    if (audition !== 'none') {
      handleInput(s, 'start', 31);
      if (audition === 'back') handleInput(s, 'back', 32);
      else {
        while (s.auto) tick(s, s.due);
        tick(s, s.finaleAt + FINALE_MS);
      }
    }
    assert.equal(s.mode, 'edit');
    for (const mode of ['personal', 'picker', 'play']) {
      handleInput(s, 'back', 9000);
      assert.equal(s.mode, mode);
    }
    assert.deepEqual({ strip: s.strip, step: s.step, direction: s.direction }, expected);
    assert.equal(s.auto, false);
    assert.equal(handleInput(s, 'cw', 9001).note, ROLLS[expected.strip].notes[expected.step + 1]);
    assert.equal(handleInput(s, 'back', 9002).exit, true);
    const fresh = createState(serialize(s));
    assert.deepEqual(fresh.custom, [60, null, null, null, null, null, null, null]);
    assert.equal(fresh.beforeEdit, null);
    assert.equal(fresh.step, -1);
  }
});

test('choosing Play after editing explicitly loads the personal roll at its first column', () => {
  const s = createState();
  handleInput(s, 'cw', 1, 4);
  edit(s);
  handleInput(s, 'ok', 30);
  handleInput(s, 'back', 31);
  handleInput(s, 'cw', 32);
  assert.equal(s.personalAction, 0);
  handleInput(s, 'ok', 33);
  assert.equal(s.mode, 'play');
  assert.equal(s.strip, CUSTOM_STRIP);
  assert.equal(s.step, -1);
  assert.equal(handleInput(s, 'cw', 34).note, 60);
  assert.equal(s.beforeEdit, null);
});
