import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rename, rm, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const emulator = resolve(process.env.SPINDLE_EMULATOR_DIR || join(homedir(), '.cache', 'studio149', 'spindle', 'emulator'));
export const pin = {
  repository: 'https://github.com/busy-app/busybar-emulator.git',
  release: 'v0.1.0-beta.8',
  revision: 'dc97750700d5a8921d7b34a598b786bbd9381139',
  firmware: '1.5.1',
  api: '27.16.0',
};

function git(cwd, ...args) {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).trim();
}
export async function verifyEmulator(dir = emulator) {
  assert.equal(Number(process.versions.node.split('.')[0]), 24, 'Use Node 24 to run the BUSY toolchain.');
  assert.equal(git(dir, 'rev-parse', 'HEAD'), pin.revision,
    'Use npm run emulator:setup with a fresh SPINDLE_EMULATOR_DIR or an existing checkout at the pinned revision.');
  git(dir, 'diff', '--quiet', 'HEAD', '--');
  for (const file of ['screen.wasm', 'runtime.wasm']) {
    assert.ok((await stat(join(dir, 'packages/engine/build', pin.firmware, file))).size > 0, file);
  }
}

if (import.meta.main) {
  assert.equal(Number(process.versions.node.split('.')[0]), 24, 'Use Node 24.');
  if (!existsSync(emulator)) {
    const parent = dirname(emulator);
    await mkdir(parent, { recursive: true });
    const staging = await mkdtemp(join(parent, 'spindle-emulator-install-'));
    try {
      git(staging, 'init', '--quiet');
      git(staging, 'fetch', '--quiet', '--depth', '1', pin.repository, pin.revision);
      git(staging, 'checkout', '--quiet', '--detach', 'FETCH_HEAD');
      await verifyEmulator(staging);
      await rename(staging, emulator);
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  }
  await verifyEmulator();
  execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  console.log('Spindle emulator ready:', emulator, pin.release, 'firmware', pin.firmware);
}
