'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { pipeline } = require('node:stream/promises');
const { execFileSync } = require('node:child_process');
const { ZipFile } = require('yazl');
const { hash, revision, testSourceState, verifyMarketplaceIcon, payload, inspectVsix } = require('../tools/release-evidence.cjs');
const scratch = path.resolve(__dirname, '../.codex-temp');

test('release payload rejects Marketplace icons outside the supported PNG dimensions', t => {
  fs.mkdirSync(scratch, { recursive: true });
  const root = fs.mkdtempSync(path.join(scratch, 'marketplace-icon-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ icon: 'icon.png' }));
  const icon = fs.readFileSync(path.resolve(__dirname, '../media/icon.png'));
  fs.writeFileSync(path.join(root, 'icon.png'), icon);
  verifyMarketplaceIcon(root);
  for (const [width, height] of [[1192, 1192], [1025, 300], [300, 1025], [127, 300], [300, 127]]) {
    const oversized = Buffer.from(icon);
    oversized.writeUInt32BE(width, 16); oversized.writeUInt32BE(height, 20);
    fs.writeFileSync(path.join(root, 'icon.png'), oversized);
    assert.throws(() => payload(root), /Marketplace icon must be between 128 and 1024/);
  }
  for (const data of [Buffer.from('not a PNG'), Buffer.alloc(24)]) {
    fs.writeFileSync(path.join(root, 'icon.png'), data);
    assert.throws(() => verifyMarketplaceIcon(root), /must be a PNG/);
  }
});

test('VSIX inspection requires exact runtime bytes and rejects source leaks, stale output and duplicates', async t => {
  fs.mkdirSync(scratch, { recursive: true });
  const root = fs.mkdtempSync(path.join(scratch, 'vsix-boundary-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const required = [['extension/dist/extension.js', 'public runtime']];
  const expected = new Map(required.map(([name, data]) => [name, hash(data)]));
  const metadata = [['[Content_Types].xml', '<Types/>'], ['extension.vsixmanifest', '<PackageManifest/>']];
  let count = 0;
  async function archive(files) {
    const zip = new ZipFile(), filename = path.join(root, `${count++}.vsix`);
    const written = pipeline(zip.outputStream, fs.createWriteStream(filename));
    for (const [name, data] of files) zip.addBuffer(Buffer.from(data), name);
    zip.end(); await written; return filename;
  }
  const files = [...required, ...metadata];
  const receipt = await inspectVsix(await archive(files), expected);
  assert.equal(Object.keys(receipt).length, 3);
  await inspectVsix(await archive(files), expected, { universal: true });
  await assert.rejects(inspectVsix(await archive([...required, metadata[0], ['extension.vsixmanifest', '<Identity TargetPlatform="win32-x64"/>']]), expected, { universal: true }), /must not restrict/);
  const documented = new Map([...expected, ['extension/README.md', hash('readme')], ['extension/CHANGELOG.md', hash('changelog')]]);
  await inspectVsix(await archive([...files, ['extension/readme.md', 'readme'], ['extension/changelog.md', 'changelog']]), documented);
  for (const name of ['extension/proprietary/src/service.ts', 'extension/dist/commercial/service.js', 'extension/dist/license-access.js', 'extension/dist/license-service.js', 'extension/dist/commercial/service.js.map', 'extension/.git/config', 'extension/dist/stale.js']) {
    await assert.rejects(inspectVsix(await archive([...files, [name, 'leak']]), expected), /Unexpected/);
  }
  for (const name of ['extension/dist/commercial/service.js', 'extension/dist/license-service.js']) {
    const mistakenlyAllowed = new Map([...expected, [name, hash('obsolete')]]);
    await assert.rejects(inspectVsix(await archive([...files, [name, 'obsolete']]), mistakenlyAllowed), /Unexpected/);
  }
  await assert.rejects(inspectVsix(await archive([...files, required[0]]), expected), /duplicate/);
  await assert.rejects(inspectVsix(await archive(files.slice(1)), expected), /Missing or changed/);
  await assert.rejects(inspectVsix(await archive([['extension/dist/extension.js', 'changed'], ...files.slice(1)]), expected), /Missing or changed/);
});

test('release revisions reject dirty inputs and a nested directory masquerading as the public root', t => {
  fs.mkdirSync(scratch, { recursive: true });
  const root = fs.mkdtempSync(path.join(scratch, 'release-revision-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = args => execFileSync('git', ['-C', root, ...args], { windowsHide: true });
  git(['init', '--quiet']); fs.writeFileSync(path.join(root, 'input.txt'), 'original');
  assert.throws(() => revision(root), /Commit reviewed release inputs/);
  git(['add', '--', 'input.txt']);
  git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'fixture']);
  const before = revision(root); assert.match(before, /^[0-9a-f]{40}$/);
  fs.mkdirSync(path.join(root, 'proprietary'));
  assert.throws(() => revision(path.join(root, 'proprietary')), /independent Git roots/);
  fs.writeFileSync(path.join(root, 'input.txt'), 'changed');
  assert.throws(() => revision(root), /Commit reviewed release inputs/);
  fs.writeFileSync(path.join(root, 'README.md'), 'uncommitted test source');
  const state = testSourceState(root);
  assert.equal(state.baseRevision, before);
  assert.ok(state.status.includes('README.md'));
  assert.equal(state.files['README.md'], hash('uncommitted test source'));
  fs.writeFileSync(path.join(root, 'README.md'), 'changed during packaging');
  assert.notDeepEqual(testSourceState(root), state, 'test packaging detects uncommitted source drift');
  assert.throws(() => testSourceState(path.join(root, 'proprietary')), /independent Git root/);
  assert.throws(() => revision(root), /Commit reviewed release inputs/, 'test snapshots do not relax the normal release guard');
});
