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
const { decodePng } = await tool('capture/icon.mjs');
const { checkCatalogPng } = await tool('capture/catalog-png.mjs');
const { barLog } = await tool('cli/system.mjs');
const { runOutcome } = await tool('cli/app-log.mjs');
const { ROLLS, CUSTOM_STRIP } = await import('../src/music.ts');
const { id, version } = JSON.parse(await readFile(join(root, 'src/appmeta/manifest.json')));
const out = join(root, '.busy-artifacts');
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
  return Array.from({ length: CUSTOM_STRIP }, (_, i) => {
    const x = 112 + (i % 3) * 11;
    const y = 65 + Math.floor(i / 3) * 6;
    return (frame[y * 80 + (x >> 1)] >> (4 * (x % 2))) & 15;
  }).join(',');
}
const emptyStamps = '6,6,6,6,6,6';
const earnedStamps = '15,15,15,15,15,15';
const title = frame => rearRegion(frame, 24, 21, 96, 18);
const bravo = frame => rearRegion(frame, 72, 24, 60, 29);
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
// Match every pixel of a front scene to its native asset. A change-only
// comparison would also pass if a different song or the old spool was shown.
async function expectFront(name, captureAs) {
  const { width, height, rgba } = decodePng(await readFile(join(root, 'src', 'assets', name + '.png')));
  assert.equal(width, 72);
  assert.equal(height, 16);
  const expected = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    expected[3*i] = rgba[4*i+2];
    expected[3*i+1] = rgba[4*i+1];
    expected[3*i+2] = rgba[4*i];
  }
  await until('front ' + name, async () => (await frame('front')).equals(expected));
  if (captureAs) {
    const png = encodeScreenPng('front', await frame('front'));
    assert.equal(checkCatalogPng(png, 'front').verdict, 'pass');
    await writeFile(join(out, captureAs + '-front.png'), png);
  }
}

function editorGlyph(frame, cell, selected) {
  // The selected key has dark lettering on turquoise. Other keys use light ink.
  let mask = '';
  for (let y = 2; y < 7; y++) {
    for (let x = 3 + cell * 9; x < 6 + cell * 9; x++) {
      const red = frame[3 * (y * 72 + x) + 2];
      mask += (selected ? red < 64 : red >= 128) ? '1' : '0';
    }
  }
  return mask;
}

async function logs() {
  const log = await barLog(server.port);
  assert.ok(log.lines, log.failed);
  return log.lines;
}
async function pitches() {
  const result = [];
  for (const line of await logs()) {
    if (line.text.includes('Audio: failed to open')) throw Error(line.text);
    if (line.text.startsWith('Audio: ') && line.text.includes('/' + id + '/')) {
      const note = line.text.match(/\/sounds\/tine-(\d+)\.snd, /);
      assert.ok(note, line.text);
      result.push(Number(note[1]));
    }
  }
  return result;
}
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
  await until('classical stamp ' + (index + 1), async () => (await saved())?.stamps[index] === true, 15000);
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
  await run();
  await until('the opening roll and six empty stamp slots', async () => stampLevels(await frame('back')) === emptyStamps);
  await expectFront('ready-0');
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
  // Leave a built-in roll through the nested personal editor, without loading
  // its paper. Cancel must recover the same title and the fifth detent.
  await repeat('ok', 1);
  await repeat('down', 1);
  await repeat('ok', 1);
  await repeat('up', 1);
  await expectFront('action-1');
  await repeat('ok', 1);
  await repeat('back', 3);
  await until('the original roll and fifth detent after cancelling Edit', async () => {
    const back = await frame('back');
    return title(back).equals(title(playing.back)) &&
      rearRegion(back, 8, 60, 26, 14).equals(rearRegion(playing.back, 8, 60, 26, 14));
  });
  checks.push('Cancelling the personal editor restores the original song and paper position');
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
  for (let index = 0; index < CUSTOM_STRIP; index++) {
    await expectFront('roll-card-' + index, 'picker-' + index);
    await repeat('ok', 1);
    await expectFront('ready-' + index);
    await repeat('ok', 1);
    await repeat('up', 1);
  }
  await expectFront('roll-card-' + CUSTOM_STRIP, 'picker-' + CUSTOM_STRIP);
  await repeat('up', 1);
  await expectFront('roll-card-0');
  await repeat('down', 1);
  await expectFront('roll-card-' + CUSTOM_STRIP);
  await repeat('ok', 1);
  await expectFront('action-0', 'personal-play');
  await repeat('up', 1);
  await expectFront('action-1', 'personal-edit');
  await repeat('down', 1);
  await expectFront('action-0');
  await repeat('ok', 1);
  await expectFront('blank-roll');
  await repeat('ok', 1);
  await repeat('back', 1);
  await expectFront('action-1');
  await repeat('back', 1);
  await expectFront('roll-card-' + CUSTOM_STRIP);
  await repeat('up', 1);
  await expectFront('roll-card-0');
  await repeat('ok', 1);
  await expectFront('ready-0');
  checks.push('All seven front-facing titles match their roll, all six built-ins load the named roll, and the picker wraps both ways');
  checks.push('Both personal actions, blank-paper editing and Back navigation display their expected front cards');
  await repeat('up', 45);
  await waitForStamp(0);
  // The clockwork bird leans forward between 700 and 1400 ms.
  await delay(850);
  const finale = await capture('bow');
  checked('Finishing Für Elise earns just its stamp and reveals the bow', !(await saved()).stamps[1] &&
    stampLevels(finale.back) === '15,6,6,6,6,6' && !finale.front.equals(playing.front) && !bravo(finale.back).equals(bravo(playing.back)));
  await played('up', 76);
  checks.push('One more turn after the finale restarts the roll');
  // Send four wheel clicks at transport speed. The numeric counter must reach
  // the same 05/45 printed by the slow pass, with no trail of delayed plucks.
  for (let n = 0; n < 4; n++) await press('up');
  const counter = frame => rearRegion(frame, 8, 60, 26, 14);
  await until('the fast spin to reach 05/45', async () => counter(await frame('back')).equals(counter(playing.back)));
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
  for (const index of [1,2]) {
    await repeat('ok', 1);
    await repeat('up', 1);
    await repeat('ok', 1);
    await repeat('start', 1);
    await waitForStamp(index);
  }
  assert.deepEqual((await saved()).stamps, [true,true,true,false,false,false]);
  checks.push('Ode to Joy and Brahms’s Lullaby complete on auto-play and earn independent stamps');

  for (const [index, first, frameName] of [[3,69,'greensleeves'],[4,72,'frere-jacques'],[5,76,'jingle-bells']]) {
    await repeat('ok', 1);
    await repeat('up', 1);
    if (index === 5) await capture('expanded-picker');
    await repeat('ok', 1);
    await played('up', first);
    await repeat('up', 3);
    const newRoll = await capture(frameName);
    checked(ROLLS[index].name + ' opens its own roll and plays its opening note',
      !title(newRoll.back).equals(title(opening.back)) && !newRoll.front.equals(playing.front));
    await repeat('up', ROLLS[index].notes.length - 4);
    await waitForStamp(index);
  }
  checked('Each new roll earns a separate stamp', (await saved()).stamps.every(Boolean));

  // Jingle Bells -> Your Strip -> Edit. Punch C4, C4, rest, E4, then four rests.
  await repeat('ok', 1);
  await repeat('up', 1);
  await repeat('ok', 1);
  await repeat('up', 1);
  await repeat('ok', 1);
  await played('ok', 60);
  await repeat('up', 1);
  await played('ok', 60);
  await repeat('up', 2);
  for (const pitch of [60,62,64]) {
    // Let each editor preview and flash settle before listening for the next pitch.
    await delay(300);
    await played('ok', pitch);
  }
  const custom = [60,60,null,64,null,null,null,null];
  await until('editor write to native storage', async () => (await saved())?.custom[3] === 64);
  const persisted = await saved();
  assert.deepEqual(persisted.custom, custom);
  await until('selected E in the fourth front edit cell', async () =>
    editorGlyph(await frame('front'), 3, true) === '111100110100111');
  const editor = await capture('editor');
  checked('The front editor draws C, C, a rest and the selected E after those notes are saved',
    editorGlyph(editor.front, 0, false) === '011100100100011' &&
    editorGlyph(editor.front, 1, false) === '011100100100011' &&
    editorGlyph(editor.front, 2, false) === '000000111000000' &&
    !rearArt(editor.back).equals(rearArt(picker.back)));
  await played('start', 60);
  await repeat('back', 1);
  await delay(450);
  const returnedEditor = await frame('back');
  checked('Back from an audition returns to the editor', rearArt(editor.back).equals(rearArt(returnedEditor)));
  await repeat('back', 3);
  await verifyRun(false);
  await press('back');
  await verifyRun(true);
  checks.push('Back traverses the editor menus and exits cleanly from playback');

  await run();
  assert.deepEqual(await saved(), persisted);
  await until('all six stamps after relaunch', async () => stampLevels(await frame('back')) === earnedStamps);
  const reopened = await capture('collection');
  checked('Relaunch shows the collected stamps on the opening roll',
    title(opening.back).equals(title(reopened.back)) && opening.front.equals(reopened.front));
  await repeat('ok', 1);
  await repeat('down', 1);
  await repeat('ok', 2);
  await expectFront('ready-' + CUSTOM_STRIP);
  await played('up', 60);
  await played('up', 60);
  await silent('up', 120);
  await played('up', 64);
  await repeat('up', 4);
  await delay(220);
  const personalFinale = await capture('personal-bow');
  checked('The reloaded personal tune plays repeated pitches and a rest and earns its own bow',
    bravo(personalFinale.back).equals(bravo(finale.back)) && !bravo(personalFinale.back).equals(bravo(reopened.back)));
  assert.deepEqual(await saved(), persisted);
  await press('back');
  await verifyRun(true);
  checks.push('Replaying the personal strip preserves all six stamps; second exit is clean');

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
    const captures = { 'front-1': 'playing-front', 'front-2': 'bow-front', 'front-3': 'editor-front',
      'front-4': 'greensleeves-front', 'front-5': 'frere-jacques-front', 'front-6': 'jingle-bells-front', 'front-7': 'expanded-picker-front',
      'front-8': 'opening-front', 'front-9': 'personal-edit-front',
      'back-5': 'expanded-picker-back', 'back-1': 'opening-back', 'back-2': 'picker-back', 'back-3': 'editor-back', 'back-4': 'bow-back' };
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
