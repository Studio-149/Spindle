import assert from 'node:assert/strict';
import test from 'node:test';
import { renderDisplay } from '../src/display.ts';
import { CUSTOM_STRIP, ROLLS } from '../src/music.ts';
import { createState, handleInput } from '../src/transport.ts';
import type { State } from '../src/transport.ts';

function frontPlate(s: State): string {
  const plate = renderDisplay(s, 100).front.find(e => e.id === 'spool');
  assert.equal(plate?.type, 'image');
  return plate.path;
}

function grid(s: State): string[] {
  const cells = renderDisplay(s, 100).front.find(e => e.id === 'punches');
  assert.equal(cells?.type, 'xpmbitmap');
  return cells.data.split('\n').slice(-7);
}

test('the front identifies the ready roll, every picker entry, and both personal actions', () => {
  const s = createState();
  assert.equal(frontPlate(s), 'images/ready-0.png');
  handleInput(s, 'ok', 1);
  for (let i = 0; i < ROLLS.length; i++) {
    assert.equal(frontPlate(s), 'images/roll-card-' + i + '.png');
    if (i < CUSTOM_STRIP) {
      handleInput(s, 'ok', 5);
      assert.equal(frontPlate(s), 'images/ready-' + i + '.png');
      handleInput(s, 'cw', 6);
      assert.equal(frontPlate(s), 'images/spool-' + i + '.png');
      handleInput(s, 'ok', 7);
      handleInput(s, 'cw', 8);
    }
  }
  handleInput(s, 'ok', 9);
  assert.equal(frontPlate(s), 'images/action-0.png');
  handleInput(s, 'cw', 10);
  assert.equal(frontPlate(s), 'images/action-1.png');
});

test('the front editor marks the active column, its pitch and rests without colour alone', () => {
  const s = createState();
  s.mode = 'edit';
  s.strip = CUSTOM_STRIP;
  const blank = grid(s);
  assert.ok(blank.every(row => row.length === 72));
  assert.equal(blank[0].indexOf('aaaaa'), 2);
  handleInput(s, 'ok', 1);
  assert.notDeepEqual(grid(s), blank);
  handleInput(s, 'cw', 2);
  assert.equal(grid(s)[0].indexOf('aaaaa'), 11);
  assert.ok(grid(s).some(row => row.includes('w')));
});
