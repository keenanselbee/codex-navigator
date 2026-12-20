'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { test } = require('node:test');
const { createTestRun, runLoggedHost, hostLogEvidence } = require('../tools/test-run.cjs');

function fixture(t) {
  const scratch = path.join(__dirname, '..', '.codex-temp');
  fs.mkdirSync(scratch, { recursive: true });
  const directory = fs.mkdtempSync(path.join(scratch, 'test-run-check-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true, maxRetries: 5 }));
  return directory;
}

test('successful cleanup retains evidence and unlinks a junction without touching its target', async t => {
  const scratch = fixture(t);
  const sibling = path.join(scratch, 'old-run');
  fs.mkdirSync(sibling);
  const sentinel = path.join(sibling, 'keep.txt');
  fs.writeFileSync(sentinel, 'old evidence');
  const run = createTestRun(scratch, 'success-');
  fs.symlinkSync(sibling, path.join(run.directory, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
  const profile = path.join(run.directory, 'profile');
  fs.mkdirSync(path.join(profile, 'logs'), { recursive: true });
  fs.writeFileSync(path.join(profile, 'logs', 'renderer.log'), 'renderer evidence');
  fs.writeFileSync(path.join(profile, 'cache'), 'disposable');
  const result = path.join(run.directory, 'result.json');
  fs.writeFileSync(result, '{}');
  const log = path.join(run.directory, 'host.log');
  const child = spawn(process.execPath, ['-e', 'process.stdout.write("x".repeat(200000))']);
  await runLoggedHost(child, log, 10000, 'Test host');
  run.clean(['result.json', 'host.log'], hostLogEvidence(run.directory));

  assert.deepEqual(fs.readdirSync(run.directory).sort(), ['host.log', 'result.json', 'vscode-logs']);
  assert.equal(fs.statSync(log).size, 200000);
  assert.equal(fs.readFileSync(path.join(run.directory, 'vscode-logs', 'renderer.log'), 'utf8'), 'renderer evidence');
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'old evidence');
});

test('temporary log locks retry and persistent locks preserve the entire profile', t => {
  const run = createTestRun(fixture(t), 'locked-');
  const logs = path.join(run.directory, 'profile', 'logs');
  fs.mkdirSync(logs, { recursive: true });
  const cache = path.join(run.directory, 'profile', 'cache');
  fs.writeFileSync(cache, 'fixture');
  const rename = fs.renameSync;
  let locks = 6;
  t.mock.method(Atomics, 'wait', () => 'timed-out');
  t.mock.method(fs, 'renameSync', (source, target) => {
    if (source === logs && locks-- > 0) throw Object.assign(new Error('busy logs'), { code: 'EPERM' });
    return rename(source, target);
  });
  assert.throws(() => run.clean([], hostLogEvidence(run.directory)), /busy logs/);
  assert.equal(locks, 0);
  assert.ok(fs.existsSync(cache));
  assert.ok(fs.existsSync(logs));
  locks = 1;
  run.clean([], hostLogEvidence(run.directory));
  assert.deepEqual(fs.readdirSync(run.directory), ['vscode-logs']);
});

test('failed host logs are flushed and the disposable fixture remains', async t => {
  const run = createTestRun(fixture(t), 'failed-');
  const cache = path.join(run.directory, 'cache');
  fs.writeFileSync(cache, 'diagnostic evidence');
  const log = path.join(run.directory, 'host.log');
  const child = spawn(process.execPath, ['-e', 'process.exitCode = 7; process.stderr.write("failure evidence")']);
  await assert.rejects(async () => {
    await runLoggedHost(child, log, 10000, 'Test host');
    run.clean(['host.log']);
  }, /Test host exited with 7/);
  assert.equal(fs.readFileSync(log, 'utf8'), 'failure evidence');
  assert.equal(fs.readFileSync(cache, 'utf8'), 'diagnostic evidence');
});

test('cleanup refuses a run directory replaced with a link to another directory', t => {
  const scratch = fixture(t);
  const run = createTestRun(scratch, 'replaced-');
  const renamed = path.join(scratch, 'renamed');
  fs.renameSync(run.directory, renamed);
  const sentinel = path.join(renamed, 'keep.txt');
  fs.writeFileSync(sentinel, 'original contents');
  fs.symlinkSync(renamed, run.directory, process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => run.clean([]), /outside its original scratch directory/);
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'original contents');
});
