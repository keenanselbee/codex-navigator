'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { KeepAwake, keepAwakeMode } = require('../dist/keep-awake');
const id = n => '00000000-0000-0000-0000-' + String(n).padStart(12, '0');
const settled = () => new Promise(resolve => setImmediate(resolve));

test('keep awake is opt-in per machine and limited to local Windows hosts', () => {
  const setting = require('../package.json').contributes.configuration
    .find(group => group.properties['codexNavigator.keepAwakeWhileWorking']).properties['codexNavigator.keepAwakeWhileWorking'];
  assert.equal(setting.scope, 'machine');
  assert.equal(setting.default, 'off');
  assert.deepEqual(setting.enum, ['off', 'pluggedIn', 'always']);
  for (const value of setting.enum) {
    assert.equal(keepAwakeMode(value, 'win32'), value);
    assert.equal(keepAwakeMode(value, 'win32', 'ssh-remote'), 'off');
    assert.equal(keepAwakeMode(value, 'darwin'), 'off');
    assert.equal(keepAwakeMode(value, 'linux'), 'off');
  }
  assert.equal(keepAwakeMode(true, 'win32'), 'off');
});

test('the machine target defaults to the previous behavior and can change during work without reloading history', async t => {
  const setting = require('../package.json').contributes.configuration
    .find(group => group.properties['codexNavigator.keepAwakeTarget']).properties['codexNavigator.keepAwakeTarget'];
  assert.equal(setting.scope, 'machine');
  assert.equal(setting.default, 'computerAndScreen');
  assert.deepEqual(setting.enum, ['computerOnly', 'computerAndScreen']);
  const requests = [];
  let reads = 0;
  const monitor = new KeepAwake(() => true, async () => { reads++; return [{ id: id(1) }]; },
    async ids => new Map([...ids].map(key => [key, 'working'])),
    { update: (mode, target) => requests.push([mode, target]) });
  t.after(() => monitor.dispose());
  monitor.configure('off', 'computerOnly');
  await settled();
  assert.equal(requests.length, 0);
  for (const mode of ['pluggedIn', 'always']) {
    monitor.configure(mode);
    await settled();
    assert.deepEqual(requests.at(-1), [mode, 'computerAndScreen']);
    const before = requests.length;
    monitor.configure(mode, 'computerOnly');
    await settled();
    monitor.configure(mode, 'computerAndScreen');
    await settled();
    assert.deepEqual(requests.slice(before), [[mode, 'computerOnly'], [mode, 'computerAndScreen']]);
  }
  assert.equal(reads, 2);
});

test('initial work, concurrent chats, waiting, resumed work and disabled hooks without a sidebar', async t => {
  const updates = [], samples = [];
  let hooks = true, first = 'working', second = 'waiting';
  const monitor = new KeepAwake(() => hooks, async () => [{ id: id(1) }, { id: id(2) }], async ids => {
    samples.push([...ids]);
    return new Map([...ids].map(key => [key, key === id(1) ? first : second]));
  }, { update: mode => updates.push(mode) });
  t.after(() => monitor.dispose());
  monitor.track(id(1));
  await monitor.refresh();
  assert.equal(samples.length, 0);
  monitor.configure('pluggedIn');
  await settled();
  assert.equal(updates.at(-1), 'pluggedIn');
  first = 'ready';
  await monitor.refresh();
  assert.equal(updates.at(-1), 'off');
  second = 'working';
  await monitor.refresh();
  assert.deepEqual(samples.at(-1), [id(2)]);
  assert.equal(updates.at(-1), 'pluggedIn');
  hooks = false;
  await monitor.refresh();
  assert.equal(updates.at(-1), 'off');
  hooks = true;
  monitor.track('bad');
  await monitor.refresh();
  assert.equal(samples.length, 3);
  monitor.track(id(2));
  await monitor.refresh();
  assert.equal(updates.at(-1), 'pluggedIn');
  second = 'unknown';
  await monitor.refresh();
  assert.equal(updates.at(-1), 'off');
  await monitor.refresh();
  assert.equal(samples.length, 5, 'idle ticks do no file or runtime work');
});

test('a failed sample releases power and a late read cannot undo turning the setting off', async t => {
  let resolveRead, calls = 0;
  const updates = [];
  const monitor = new KeepAwake(() => true, async () => [{ id: id(1) }], async () => {
    if (++calls === 2) throw Error('unavailable');
    if (calls === 3) await new Promise(resolve => { resolveRead = resolve; });
    return new Map([[id(1), 'working']]);
  }, { update: mode => updates.push(mode) });
  t.after(() => monitor.dispose());
  monitor.configure('always');
  await settled();
  assert.equal(updates.at(-1), 'always');
  await monitor.refresh();
  assert.equal(updates.at(-1), 'off');
  const pending = monitor.refresh();
  await monitor.refresh();
  assert.equal(calls, 3);
  monitor.configure('off');
  resolveRead();
  await pending;
  assert.equal(updates.at(-1), 'off');
});
