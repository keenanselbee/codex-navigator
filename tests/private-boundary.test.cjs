'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');

test('free build has no private checkout or licensing configuration dependency', () => {
  const source = fs.readFileSync(path.join(root, 'tools/build.cjs'), 'utf8');
  assert.ok(!/proprietary|verifyPrivate|license-configuration/.test(source));
  assert.equal(typeof require('../tools/build.cjs').build, 'function');
});

test('public source has no licensing runtime or private implementation dependencies', () => {
  for (const name of fs.readdirSync(path.join(root, 'src')).filter(name => name.endsWith('.ts'))) {
    assert.ok(!/^license(?:-|\.)/.test(name), name + ' is obsolete');
    const source = fs.readFileSync(path.join(root, 'src', name), 'utf8');
    assert.ok(!/from\s+['"][^'"]*proprietary\//.test(source), name + ' is public');
  }
  const exclusions = fs.readFileSync(path.join(root, '.vscodeignore'), 'utf8').split(/\r?\n/);
  for (const required of ['proprietary/**', 'z backup/**', 'src/**', 'tests/**', 'dist/**/*.map', 'dist/**/*.d.ts', 'dist/commercial/**', 'dist/license*.js']) {
    assert.ok(exclusions.includes(required), required);
  }
});

test('public source export excludes private source, build output and scratch files', () => {
  const files = require('../tools/public-source.cjs').publicFiles(root).map(name => name.replaceAll('\\', '/'));
  assert.ok(files.includes('src/chat-sidebar.ts'));
  assert.ok(files.includes('tools/build.cjs'));
  assert.ok(files.every(name => !/(^|\/)(proprietary|z backup|dist|node_modules|\.codex-temp|\.git)(\/|$)/.test(name)));
});

test('retired backup content stays outside public source and VSIX file lists', async t => {
  const scratch = path.join(root, '.codex-temp');
  fs.mkdirSync(scratch, { recursive: true });
  const fixture = fs.mkdtempSync(path.join(scratch, 'retired-backup-boundary-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  for (const name of ['z backup/proprietary/src/service.ts', 'z backup/proprietary/dist/service.js',
    'docs/z backup/proprietary/retired.md', 'docs/z backup/retired.md', 'src/public.ts', 'dist/public.js']) {
    const file = path.join(fixture, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '// synthetic boundary sentinel');
  }
  fs.copyFileSync(path.join(root, '.vscodeignore'), path.join(fixture, '.vscodeignore'));
  const sourceFiles = require('../tools/public-source.cjs').publicFiles(fixture).map(name => name.replaceAll('\\', '/'));
  assert.ok(sourceFiles.includes('src/public.ts'));
  assert.ok(sourceFiles.every(name => !name.includes('z backup/')));
  const { listFiles, PackageManager } = require('@vscode/vsce');
  const packageFiles = await listFiles({ cwd: fixture, manifest: {}, packageManager: PackageManager.None });
  assert.ok(packageFiles.includes('dist/public.js'));
  assert.ok(packageFiles.every(name => !name.replaceAll('\\', '/').includes('z backup/')));
});
