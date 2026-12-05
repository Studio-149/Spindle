import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { createAudio, withSoundSetting } from '../src/audio.ts';

// Keep each device acknowledgement pending so rapid hand movements and delayed
// RPC replies can be interleaved deterministically, without real sound or sleeps.
function rig() {
  const log: (number | 'stop')[] = [];
  const pending: ReturnType<typeof Promise.withResolvers<void>>[] = [];
  let time = 0;
  function command(event: number | 'stop') {
    const gate = Promise.withResolvers<void>();
    log.push(event);
    pending.push(gate);
    return gate.promise;
  }
  const audio = createAudio(command, () => command('stop'), () => time);
  async function reply(failure = false) {
    const gate = pending.shift();
    assert.ok(gate, 'one outstanding device request');
    if (failure) gate.reject(Error('Emulated RPC failure'));
    else gate.resolve();
    await setImmediate();
  }
  return { audio, log, reply, advance: (ms: number) => { time += ms; } };
}

test('a brief device stall preserves the next two plucks in order, even a repeated pitch', async () => {
  const { audio, log, reply, advance } = rig();
  audio.pluck(76);
  advance(40);
  audio.pluck(75);
  advance(40);
  audio.pluck(75);
  assert.deepEqual(log, [76]);
  await reply();
  assert.deepEqual(log, [76, 75]);
  await reply();
  assert.deepEqual(log, [76, 75, 75]);
  await reply();
});

test('a hard spin keeps only the two newest waiting plucks', async () => {
  const { audio, log, reply } = rig();
  for (const pitch of [76, 75, 74, 73, 72]) audio.pluck(pitch);
  await reply();
  await reply();
  await reply();
  assert.deepEqual(log, [76, 73, 72]);
});

test('a change of direction replaces unplayed forward notes with the reverse note', async () => {
  const { audio, log, reply } = rig();
  audio.pluck(76);
  audio.pluck(75);
  audio.pluck(76);
  audio.discardPending();
  audio.pluck(71);
  await reply();
  await reply();
  assert.deepEqual(log, [76, 71]);
});

test('a blank paper column cancels the pending pluck and leaves the previous tine ringing', async () => {
  const { audio, log, reply } = rig();
  audio.pluck(60);
  audio.pluck(62);
  audio.discardPending();
  await reply();
  assert.deepEqual(log, [60]);
  audio.pluck(64);
  await reply();
  assert.deepEqual(log, [60, 64]);
});

test('a pluck older than 120 ms is dropped when the speaker is finally available', async () => {
  const { audio, log, reply, advance } = rig();
  audio.pluck(60);
  audio.pluck(62);
  advance(121);
  await reply();
  assert.deepEqual(log, [60]);
  audio.pluck(64);
  await reply();
  assert.deepEqual(log, [60, 64]);
});

test('pausing stops an outstanding pluck before accepting the next fresh note', async () => {
  const { audio, log, reply } = rig();
  audio.pluck(60);
  audio.pluck(62);
  const silenced = audio.silence();
  audio.pluck(64);
  await reply();
  assert.deepEqual(log, [60, 'stop']);
  await reply();
  assert.deepEqual(log, [60, 'stop', 64]);
  await reply();
  await silenced;
});

test('exit discards replay while a stop is in flight and waits for the same acknowledgement', async () => {
  const { audio, log, reply } = rig();
  audio.pluck(76);
  await reply();
  const paused = audio.silence();
  assert.deepEqual(log, [76, 'stop']);
  audio.pluck(75);
  const exiting = audio.silence();
  let detached = false;
  const cleanup = exiting.then(() => { detached = true; });
  await setImmediate();
  assert.equal(detached, false);
  await reply();
  await Promise.all([cleanup, paused]);
  assert.equal(detached, true);
  assert.deepEqual(log, [76, 'stop']);
});

test('exit covers cold-amplifier latency and avoids a global stop when the tine has decayed', async () => {
  const { audio, log, reply, advance } = rig();
  await audio.silence();
  assert.deepEqual(log, []);
  audio.pluck(60);
  await reply();
  advance(890);
  const firstExit = audio.silence();
  await reply();
  await firstExit;
  assert.deepEqual(log, [60, 'stop']);
  audio.pluck(62);
  await reply();
  advance(951);
  await audio.silence();
  assert.deepEqual(log, [60, 'stop', 62]);
});

test('a rejected play or stop releases the queue for later fresh notes', async () => {
  const { audio, log, reply } = rig();
  audio.pluck(60);
  audio.pluck(62);
  await reply(true);
  assert.deepEqual(log, [60, 62]);
  await reply();
  const silenced = audio.silence();
  audio.pluck(64);
  await reply(true);
  assert.deepEqual(log, [60, 62, 'stop', 64]);
  await reply();
  await silenced;
});

function settingsRig() {
  const gates: ReturnType<typeof Promise.withResolvers<boolean>>[] = [];
  const heard: number[] = [];
  let time = 0;
  const voice = { pluck: (pitch: number) => { heard.push(pitch); }, discardPending() {}, silence: async () => {} };
  const audio = withSoundSetting(voice, () => {
    const gate = Promise.withResolvers<boolean>();
    gates.push(gate);
    return gate.promise;
  }, () => time);
  return { audio, gates, heard, at: (value: number) => { time = value; } };
}

test('one failed mute read recovers on a later pluck without overlapping requests or playing stale notes', async () => {
  const r = settingsRig();
  r.audio.pluck(76);
  r.gates[0].reject(new Error('timeout'));
  await setImmediate();
  r.at(100);
  r.audio.pluck(75);
  assert.equal(r.gates.length, 1);
  r.at(260);
  r.audio.pluck(76);
  r.at(275);
  r.audio.pluck(74);
  assert.equal(r.gates.length, 2);
  assert.deepEqual(r.heard, []);
  r.gates[1].resolve(true);
  await setImmediate();
  assert.deepEqual(r.heard, [74]);
  r.audio.pluck(72);
  assert.deepEqual(r.heard, [74, 72]);
  assert.equal(r.gates.length, 2);
});

test('a late settings reply cannot replay a rest, an expired note, a muted pluck, or a note after exit', async () => {
  for (const event of ['rest', 'expire', 'mute', 'exit']) {
    const r = settingsRig();
    r.audio.pluck(76);
    if (event === 'rest') r.audio.discardPending();
    if (event === 'expire') r.at(121);
    if (event === 'exit') await r.audio.silence();
    r.gates[0].resolve(event !== 'mute');
    await setImmediate();
    if (event === 'mute') r.audio.pluck(75);
    assert.deepEqual(r.heard, [], event);
    assert.equal(r.gates.length, 1, event);
  }
});
