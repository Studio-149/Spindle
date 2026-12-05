import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { ROLLS } from '../src/music.ts';
import { AUTO_LEAD_MS, FINALE_MS, createState, handleInput, serialize, tick } from '../src/transport.ts';
import type { State } from '../src/transport.ts';

function pick(s: State, strip: number) {
  handleInput(s, 'ok', 5);
  const turns = (strip - s.picker + ROLLS.length) % ROLLS.length;
  if (turns) handleInput(s, 'cw', 10, turns);
  handleInput(s, 'ok', 15);
}

test('all six rolls are longer and retain their opening phrases', () => {
  assert.equal(ROLLS.length, 6);
  assert.deepEqual(ROLLS.map(r => r.notes.length), [92, 128, 101, 89, 128, 114]);
  assert.ok(ROLLS.every(r => r.notes[0] !== null && r.notes.length * r.tempo > 14000));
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
  const n = ROLLS[0].notes.length;
  for (const start of [0, 1, n - 2, n - 1, n]) {
    for (const distance of [1, 3, n, n * 2 + 1]) {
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

test('auto waits 750 ms at the start, then plays at tempo without catch-up bursts', () => {
  const s = createState();
  const start = handleInput(s, 'start', 100);
  assert.equal(start.changed, true);
  assert.equal(start.moved, false);
  assert.equal(start.note, null);
  assert.equal(s.step, -1);
  assert.equal(s.auto, true);
  assert.equal(s.due, 850);
  assert.equal(tick(s, 849).changed, false);
  assert.equal(tick(s, 850).note, 76);
  assert.equal(tick(s, 1029).changed, false);
  assert.equal(tick(s, 1030).note, 75);
  assert.equal(tick(s, 2000).note, 76);
  assert.equal(s.step, 2);
  assert.equal(s.due, 2180);
  assert.equal(handleInput(s, 'ccw', 2050).note, 75);
  assert.equal(s.auto, false);
  assert.equal(tick(s, 3000).changed, false);
  assert.equal(handleInput(s, 'start', 3100).note, 76);
  assert.equal(handleInput(s, 'start', 3101).silence, true);
  assert.equal(s.auto, false);
  assert.equal(s.due, 0);
});

test('a late timer corrects gentle drift but never compresses the following note to a burst', () => {
  const s = createState();
  handleInput(s, 'start', 100);
  assert.equal(tick(s, 880).note, 76);
  assert.equal(s.due, 1030);
  assert.equal(tick(s, 1100).note, 75);
  assert.equal(s.due, 1235);
  assert.equal(tick(s, 1600).note, 76);
  assert.equal(s.due, 1780);
});

test('the pause button, wheel takeover, picker and Back cancel the lead-in', () => {
  for (const key of ['start', 'cw', 'ccw', 'ok', 'back'] as const) {
    const s = createState();
    handleInput(s, 'start', 100);
    const e = handleInput(s, key, 300);
    assert.equal(e.note, key === 'cw' ? 76 : null);
    assert.equal(s.auto, false);
    assert.equal(tick(s, 1000).moved, false);
  }
});

test('replaying a roll in auto gets a fresh lead-in, unlike hand cranking', () => {
  const s = createState();
  handleInput(s, 'cw', 10, ROLLS[0].notes.length);
  assert.equal(s.stamps[0], true);
  assert.equal(handleInput(s, 'start', 20).moved, false);
  assert.equal(s.step, -1);
  assert.equal(tick(s, 20 + AUTO_LEAD_MS).note, 76);
});

test('each classical completion awards its own stamp, bows for three seconds, and replays', () => {
  const s = createState();
  for (let strip = 0; strip < ROLLS.length; strip++) {
    pick(s, strip);
    const roll = ROLLS[strip];
    handleInput(s, 'start', 100);
    let final;
    for (let i = 0; i < roll.notes.length; i++) {
      final = tick(s, 100 + AUTO_LEAD_MS + roll.tempo * i);
      assert.equal(final.note, roll.notes[i]);
      assert.equal(s.step, i);
    }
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
  handleInput(s, 'cw', 0);
  handleInput(s, 'start', 1);
  assert.equal(handleInput(s, 'ok', 2).silence, true);
  assert.equal(s.mode, 'picker');
  assert.equal(s.auto, false);
  handleInput(s, 'ccw', 3);
  assert.equal(s.picker, ROLLS.length - 1);
  handleInput(s, 'back', 4);
  assert.equal(s.mode, 'play');
  assert.equal(s.step, 1);
  pick(s, 2);
  assert.equal(s.strip, 2);
  assert.equal(s.step, -1);
  assert.equal(handleInput(s, 'back', 30).exit, true);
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
  for (const roll of ROLLS) {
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
