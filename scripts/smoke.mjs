import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { emulator, pin, root, verifyEmulator } from './setup.mjs';

await verifyEmulator();
const tool = path => import(pathToFileURL(join(emulator, 'packages/server', path)));
const { startServer } = await tool('server.mjs');
const { SCREENS, encodeScreenPng } = await tool('capture/png.mjs');
const { checkCatalogPng } = await tool('capture/catalog-png.mjs');
const { barLog } = await tool('cli/system.mjs');
const { runOutcome } = await tool('cli/app-log.mjs');
const { ROLLS } = await import('../src/music.ts');
const { id, version } = JSON.parse(await readFile(join(root, 'src/appmeta/manifest.json')));
const out = process.env.SPINDLE_ARTIFACTS_DIR || join(root, '.busy-artifacts');
await mkdir(out, { recursive: true });
const stateDir = await mkdtemp(join(tmpdir(), 'spindle-smoke-'));
const checks = [];
const report = { id, version, firmware: pin.firmware, api: pin.api, emulator: pin.revision, checks, passed: false };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
let server;
let launchedAt;

function checked(name, ok) {
  assert.ok(ok, name);
  checks.push(name);
}
async function cli(...args) {
  await promisify(execFile)(process.execPath, [join(root, 'node_modules/@busy-app/cli/dist/index.js'), ...args],
    { cwd: root, timeout: 120000 });
}
async function response(path, method = 'GET', body) {
  const opts = { method, signal: AbortSignal.timeout(5000) };
  if (body !== undefined) {
    opts.headers = { 'Content-Type': 'application/json' };
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(server.url + path, opts);
  if (!res.ok) throw Error(method + ' ' + path + ': ' + res.status);
  return res;
}
const press = key => response('/api/input?key=' + key, 'POST');
async function repeat(key, n) {
  for (let i = 0; i < n; i++) {
    await press(key);
    await delay(60);
  }
}
async function frame(side) {
  const bytes = Buffer.from(await (await response('/api/screen?display=' + SCREENS[side].display)).text(), 'base64');
  assert.equal(bytes.length, SCREENS[side].frameBytes);
  return bytes;
}
// Back-panel screenshot bytes contain two grayscale pixels per byte. Compare
// only the named art region so the firmware status strip cannot pass a check.
function rearRegion(frame, x, y, width, height) {
  assert.equal(x % 2 + width % 2, 0);
  const rows = [];
  for (let row = y; row < y + height; row++) {
    const start = row * 80 + x / 2;
    rows.push(frame.subarray(start, start + width / 2));
  }
  return Buffer.concat(rows);
}
const rearArt = frame => rearRegion(frame, 0, 0, 148, 80);
// The old three stamps stay in the top row; the new three are below.
function stampLevels(frame) {
  return Array.from({ length: ROLLS.length }, (_, i) => {
    const x = 112 + (i % 3) * 11;
    const y = 65 + Math.floor(i / 3) * 6;
    return (frame[y * 80 + (x >> 1)] >> (4 * (x % 2))) & 15;
  }).join(',');
}
const emptyStamps = '6,6,6,6,6,6';
const earnedStamps = '15,15,15,15,15,15';
const title = frame => rearRegion(frame, 24, 21, 96, 18);
const bravo = frame => rearRegion(frame, 72, 24, 42, 29);
const frontEmblem = (frame, x, y, w, h) => Buffer.concat(Array.from({ length: h }, (_, i) =>
  frame.subarray(((i + y) * 72 + x) * 3, ((i + y) * 72 + x + w) * 3)));
async function capture(stage) {
  const frames = {};
  for (const side of ['front', 'back']) {
    frames[side] = await frame(side);
    const png = encodeScreenPng(side, frames[side]);
    assert.equal(checkCatalogPng(png, side).verdict, 'pass', stage + ' ' + side);
    await writeFile(join(out, stage + '-' + side + '.png'), png);
  }
  return frames;
}
async function until(description, condition, timeout = 3000) {
  const end = Date.now() + timeout;
  do {
    if (await condition()) return;
    await delay(35);
  } while (Date.now() < end);
  throw Error('Timed out waiting for ' + description);
}
async function logs() {
  const log = await barLog(server.port);
  assert.ok(log.lines, log.failed);
  return log.lines;
}
async function plucks() {
  const result = [];
  for (const line of await logs()) {
    if (line.text.includes('Audio: failed to open')) throw Error(line.text);
    if (line.text.startsWith('Audio: ') && line.text.includes('/' + id + '/')) {
      const note = line.text.match(/\/sounds\/tine-(\d+)\.snd, /);
      assert.ok(note, line.text);
      result.push({ pitch: Number(note[1]), time: line.time });
    }
  }
  return result;
}
const pitches = async () => (await plucks()).map(e => e.pitch);
async function run() {
  launchedAt = Date.now();
  await cli('app', 'run', id, '--addr', new URL(server.url).host);
  await verifyRun(false);
}
async function verifyRun(exited) {
  await until(exited ? 'clean exit' : 'successful launch', async () => {
    const current = runOutcome(await logs(), id, launchedAt);
    assert.ok(!current.crashed && !current.errors.length, JSON.stringify(current));
    return current.launched && Boolean(current.exited) === exited;
  });
}
const storagePath = '/api/storage/read?path=' + encodeURIComponent('/ext/apps_data/jsrunner/' + id + '.localstorage.json');
async function saved() {
  const res = await fetch(server.url + storagePath, { signal: AbortSignal.timeout(5000) });
  if (res.status === 404) return null;
  assert.ok(res.ok, 'Read native localStorage: ' + res.status);
  const record = await res.json();
  return JSON.parse(record.data?.['spindle.v1'] ?? 'null');
}
async function waitForStamp(index) {
  await until('classical stamp ' + (index + 1), async () => (await saved())?.stamps[index] === true, 40000);
}
async function played(key, expected) {
  const count = (await pitches()).length;
  await press(key);
  await until('MIDI ' + expected, async () => (await pitches()).length > count);
  assert.deepEqual((await pitches()).slice(count), [expected]);
}
async function silent(key, ms) {
  const before = await pitches();
  await press(key);
  await delay(ms);
  assert.deepEqual(await pitches(), before);
}

// The graphical emulator hears this same SSE event and fetches these exact PCM
// bytes. This checks the headless speaker path independently of the device log.
async function firstPluck() {
  const controller = new AbortController();
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
  try {
    const stream = await fetch(server.url + '/_emu/events', { signal });
    assert.ok(stream.ok);
    await press('up');
    let pending = '';
    for await (const part of stream.body) {
      pending += Buffer.from(part).toString('utf8');
      let boundary;
      while ((boundary = pending.indexOf('\n\n')) >= 0) {
        const event = pending.slice(0, boundary);
        pending = pending.slice(boundary + 2);
        if (!event.startsWith('event: audio\ndata: ')) continue;
        const data = JSON.parse(event.slice(event.indexOf('data: ') + 6));
        if (data.action !== 'play') continue;
        const pcm = Buffer.from(await (await response('/_emu/audio?id=' + data.id)).arrayBuffer());
        assert.equal(pcm.length, Math.round(data.seconds * 44100) * 2);
        assert.ok(pcm.length > 4410);
        let peak = 0;
        for (let i = 0; i < pcm.length; i += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
        assert.ok(peak > 256 && peak < 32767, 'First pluck has an unclipped signal');
        const source = await readFile(join(root, 'src/resources/sounds/tine-76.snd'));
        assert.ok(pcm.equals(source), 'The emulated window receives the exact source E5 asset');
        report.firstPluck = { bytes: pcm.length, sha256: hash(pcm), peak };
        return;
      }
    }
    throw Error('Audio event stream ended without a pluck');
  } finally {
    controller.abort();
  }
}

try {
  // With an argument, test that exact previously built archive. With no argument,
  // build afresh so that local source edits participate in the smoke run.
  assert.ok(process.argv.length <= 3, 'Usage: node scripts/smoke.mjs [app.tgz]');
  const archive = resolve(process.argv[2] || join(root, 'dist', id + '.tgz'));
  if (!process.argv[2]) await cli('build');
  const bytes = await readFile(archive);
  report.archive = { bytes: bytes.length, sha256: hash(bytes) };
  server = await startServer({ dataDir: stateDir, port: 0, firmware: pin.firmware, allowLocal: [] });
  const api = await (await response('/api/version')).json();
  checked('Stock firmware exposes the pinned API', api.api_semver === pin.api);
  await cli('app', 'install', archive, '--addr', new URL(server.url).host);
  // Seed the previous save layout through the stock storage API before
  // launch; only Spindle's key should have its obsolete tune field removed.
  const legacy = { v: 1, custom: [60, null, 62, null, 69, null, null, 60], stamps: Array(6).fill(false) };
  const oldStorage = JSON.stringify({ format_version: 1, data: { 'spindle.v1': JSON.stringify(legacy), 'untouched': 'keep' } });
  const seedPath = storagePath.replace('/read?', '/write?');
  const seed = await fetch(server.url + seedPath, { method: 'POST', headers: {'Content-Type':'application/octet-stream'}, body:oldStorage });
  assert.ok(seed.ok, 'Seed old Spindle save: ' + seed.status);
  await run();
  await until('the opening roll and six empty stamp slots', async () => stampLevels(await frame('back')) === emptyStamps);
  await until('legacy save migration', async () => {
    const current = await saved();
    return current && !('custom' in current);
  });
  const migrated = await (await response(storagePath)).json();
  assert.equal(migrated.data.untouched, 'keep');
  assert.deepEqual(await saved(), { v: 1, stamps: legacy.stamps });
  checks.push('The old custom roll is removed while all stamps and other saved keys are unchanged');
  const opening = await capture('opening');
  checked('Both displays render on launch', ['front', 'back'].every(s => new Set(opening[s]).size >= 4));
  await silent('down', 150);
  checked('Launch and reverse at the beginning are silent', !(await pitches()).length);
  await firstPluck();
  await until('opening E5', async () => (await pitches()).length === 1);
  assert.deepEqual(await pitches(), [76]);
  await silent('down', 125);
  for (const pitch of [75,76,75,76]) await played('up', pitch);
  checked('Five hand turns send E5, D♯5, E5, D♯5, E5 to native audio', (await pitches()).length === 5);
  await delay(60);
  const playing = await capture('playing');
  checked('The front paper and rear position advance', !playing.front.equals(opening.front) && !rearArt(playing.back).equals(rearArt(opening.back)));
  await played('down', 75);
  await played('up', 76);
  for (const pitch of [71,74,72,69]) await played('up', pitch);
  await silent('up', 110);
  await silent('up', 110);
  checks.push('Reverse replays the previous pitch and two paper rests start no new audio');
  await played('start', 60);
  await silent('start', 550);
  await played('start', 64);
  await played('down', 60);
  const taken = await pitches();
  await delay(580);
  checked('Start pauses auto-play and turning the wheel takes control back', (await pitches()).length === taken.length);

  await repeat('ok', 1);
  const picker = await capture('picker');
  checked('The strip picker has its own rear panel', !rearArt(picker.back).equals(rearArt(playing.back)));
  checked('Opening Roll Library replaces the paper with a title card on the front', !picker.front.equals(playing.front));
  await repeat('up', 1);
  const nextCard = await frame('front');
  await repeat('down', 1);
  checked('Turning in Roll Library changes the front title card and reverses cleanly',
    !nextCard.equals(picker.front) && (await frame('front')).equals(picker.front));
  await repeat('ok', 1);
  await repeat('up', ROLLS[0].notes.length);
  await waitForStamp(0);
  // The clockwork bird leans forward between 700 and 1400 ms.
  await delay(850);
  const finale = await capture('bow');
  checked('Finishing Für Elise earns just its stamp and reveals the bow', !(await saved()).stamps[1] &&
    stampLevels(finale.back) === '15,6,6,6,6,6' && !finale.front.equals(playing.front) && !bravo(finale.back).equals(bravo(playing.back)));
  await played('up', 76);
  checks.push('One more turn after the finale restarts the roll');
  // Send four wheel clicks at transport speed. The numeric counter must reach
  // the same 05/92 printed by the slow pass, with no trail of delayed plucks.
  for (let n = 0; n < 4; n++) await press('up');
  const counter = frame => rearRegion(frame, 8, 60, 36, 14);
  await until('the fast spin to reach 05/92', async () => counter(await frame('back')).equals(counter(playing.back)));
  await delay(160);
  const atRest = await pitches();
  await delay(650);
  checked('A rapid spin advances every column and leaves no queued plucks after stopping',
    (await pitches()).length === atRest.length);
  await repeat('ok', 2);
  const ahead = (await pitches()).length;
  for (let n = 0; n < 5; n++) {
    await press('up');
    await delay(65);
  }
  await until('five distinct plucks at a steady hand-crank pace', async () => (await pitches()).length >= ahead + 5);
  checked('A steady five-click crank plays every pitched column in order',
    JSON.stringify((await pitches()).slice(ahead)) === JSON.stringify([76, 75, 76, 75, 76]));
  await played('down', 75);
  await delay(155);
  checked('Reversal plays the previous column with no extra forward note', (await pitches()).length === ahead + 6);
  // Play all six rolls at their real tempo, not accelerated wall time. Compare
  // every audible note and interval, including repeated pitches and rest gaps.
  const timings = report.autoplayTimings = [];
  const themes = { picker: new Set(), front: new Set(), back: new Set(), bow: new Set(), rearBow: new Set() };
  let previousCard = picker.front;
  for (const [index, roll] of ROLLS.entries()) {
    await repeat('ok', 1);
    await until('the current roll card in the library', async () => (await frame('front')).equals(previousCard));
    if (index) {
      await repeat('up', 1);
      await until('the next roll card on the front', async () => !(await frame('front')).equals(previousCard));
    }
    const themedPicker = await capture('theme-picker-' + index);
    previousCard = themedPicker.front;
    const motif = frontEmblem(themedPicker.front, 2, 2, 11, 11);
    themes.picker.add(hash(motif));
    if (index === ROLLS.length - 1) await capture('expanded-picker');
    await repeat('ok', 1);
    const before = await frame('front');
    const start = Date.now();
    await press('start');
    await until('Ready cue on the front', async () => !(await frame('front')).equals(before), 550);
    if (index === 0) await capture('ready');
    await until('the first pluck after Ready', async () => (await plucks()).some(e => e.time >= start), 2000);
    await until('the same motif in the running roll', async () => frontEmblem(await frame('front'), 59, 2, 11, 11).equals(motif));
    const themedPlay = await capture('theme-play-' + index);
    themes.front.add(hash(frontEmblem(themedPlay.front, 59, 2, 11, 11)));
    themes.back.add(hash(rearRegion(themedPlay.back, 6, 27, 14, 14)));
    const expected = roll.notes.flatMap((pitch, column) => pitch === null ? [] : [{ pitch, column }]);
    // The old first-roll stamp is already set from manual cranking. Use the
    // complete pitch sequence plus the final held columns, not that stamp, as
    // the completion boundary.
    const expectedDuration = 750 + (roll.notes.length - 1) * roll.tempo;
    await delay(Math.max(0, start + expectedDuration - Date.now()));
    await until(roll.name + ' plays to the end', async () => {
      const after = (await plucks()).filter(e => e.time >= start);
      return after.length >= expected.length;
    }, 3500);
    await waitForStamp(index);
    await until('the curtain call after ' + roll.name,
      async () => !bravo(await frame('back')).equals(bravo(playing.back)) &&
                  bravo(await frame('back')).equals(bravo(finale.back)), 3500);
    const themedBow = await capture('theme-bow-' + index);
    themes.bow.add(hash(frontEmblem(themedBow.front, 62, 2, 10, 11)));
    themes.rearBow.add(hash(rearRegion(themedBow.back, 114, 25, 12, 11)));
    const actual = (await plucks()).filter(e => e.time >= start);
    assert.deepEqual(actual.map(e => e.pitch), expected.map(e => e.pitch), roll.name);
    const lead = actual[0].time - start;
    assert.ok(lead >= 720 && lead <= 1000, roll.name + ' lead-in was ' + lead + ' ms');
    const errors = expected.slice(1).map((e, i) => {
      const target = (e.column - expected[i].column) * roll.tempo;
      return Math.abs(actual[i + 1].time - actual[i].time - target);
    }).sort((a,b) => a-b);
    const p95 = errors[Math.ceil(0.95 * errors.length) - 1];
    const max = errors.at(-1);
    timings.push({ name: roll.name, columns: roll.notes.length, notes: actual.length, leadMs: lead,
      firstToLastMs: actual.at(-1).time - actual[0].time, p95IntervalErrorMs: p95, maxIntervalErrorMs: max });
    const targetSpan = (expected.at(-1).column - expected[0].column) * roll.tempo;
    assert.ok(Math.abs(timings.at(-1).firstToLastMs - targetSpan) < targetSpan * 0.12 &&
      p95 < 100 && max < 200, roll.name + ' playback timing error: ' + JSON.stringify(timings.at(-1)));
  }
  checks.push('All six extended rolls play every note at tempo, with a visible lead-in and a clean finish');
  checked('Each roll has a distinct motif in the picker, on both displays in playback, and at its curtain call',
    Object.values(themes).every(views => views.size === ROLLS.length));

  // Cancelling while Ready must not produce a late first note.
  await repeat('ok', 2);
  const pending = (await pitches()).length;
  await press('start');
  await delay(120);
  await press('start');
  await delay(850);
  checked('Cancelling the lead-in prevents the first pluck', (await pitches()).length === pending);

  const persisted = await saved();
  checked('All six rolls earn one independent stamp', persisted.stamps.every(Boolean));
  await repeat('ok', 1);
  const wrapStart = await frame('front');
  await repeat('up', ROLLS.length);
  checked('The front picker wraps directly across the six songs', (await frame('front')).equals(wrapStart));
  await repeat('back', 2);
  await verifyRun(true);
  checks.push('Back closes the picker and exits cleanly');

  await run();
  assert.deepEqual(await saved(), persisted);
  await until('all six stamps after relaunch', async () => stampLevels(await frame('back')) === earnedStamps);
  const reopened = await capture('collection');
  checked('Relaunch shows the collected stamps on the opening roll',
    title(opening.back).equals(title(reopened.back)) && opening.front.equals(reopened.front));
  await press('back');
  await verifyRun(true);

  const settingsPath = '/api/apps/settings?app_id=' + encodeURIComponent(id);
  const settings = await (await response(settingsPath)).json();
  assert.equal(settings.values.sound, true);
  await response(settingsPath, 'PUT', { version: settings.version, values: { ...settings.values, sound: false } });
  await run();
  await until('the reopened muted roll', async () => stampLevels(await frame('back')) === earnedStamps);
  await silent('up', 250);
  const muted = await capture('muted');
  checked('Disabling sound in native Setup preserves hand cranking',
    !muted.front.equals(reopened.front) && title(muted.back).equals(title(opening.back)));
  await press('back');
  await verifyRun(true);
  checks.push('Muted launch exits cleanly');

  if (process.env.SPINDLE_CAPTURE === '1') {
    const captures = { 'front-1': 'playing-front', 'front-2': 'bow-front', 'front-3': 'ready-front',
      'front-4': 'theme-play-3-front', 'front-5': 'theme-play-4-front', 'front-6': 'theme-play-5-front', 'front-7': 'expanded-picker-front',
      'back-5': 'expanded-picker-back', 'back-1': 'opening-back', 'back-2': 'picker-back', 'back-3': 'collection-back', 'back-4': 'bow-back' };
    await mkdir(join(root, 'screenshots'), { recursive: true });
    for (const [dest, src] of Object.entries(captures)) {
      await copyFile(join(out, src + '.png'), join(root, 'screenshots', dest + '.png'));
    }
  }
  report.passed = true;
  console.log('PASS: installed archive, native controls, audio, frames, storage and clean exits. See .busy-artifacts/report.json.');
} catch (error) {
  report.error = String(error);
  if (server) {
    report.lastSave = await saved().catch(() => null);
    await capture('unexpected').catch(() => {});
  }
  throw error;
} finally {
  try {
    if (server) {
      const history = await logs().catch(() => []);
      await writeFile(join(out, 'logs.json'), JSON.stringify(history, null, 2) + '\n');
      await server.stop();
    }
  } finally {
    await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    await rm(stateDir, { recursive: true, force: true });
  }
}
