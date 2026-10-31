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
  for (const required of ['proprietary/**', 'src/**', 'tests/**', 'dist/**/*.map', 'dist/**/*.d.ts', 'dist/commercial/**', 'dist/license*.js']) {
    assert.ok(exclusions.includes(required), required);
  }
});

test('public source export excludes private source, build output and scratch files', () => {
  const files = require('../tools/public-source.cjs').publicFiles(root).map(name => name.replaceAll('\\', '/'));
  assert.ok(files.includes('src/chat-sidebar.ts'));
  assert.ok(files.includes('tools/build.cjs'));
  assert.ok(files.every(name => !/(^|\/)(proprietary|dist|node_modules|\.codex-temp|\.git)(\/|$)/.test(name)));
});
