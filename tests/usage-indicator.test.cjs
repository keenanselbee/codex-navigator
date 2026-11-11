'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { usageIndicator, usageIndicatorStates } = require('../dist/usage-indicator');
const { contributions } = require('../tools/usage-icons.cjs');
const window = (usedPercent, windowDurationMins = 300) => ({ usedPercent, windowDurationMins });
const state = usage => ({ enabled: true, supported: true, accounts: [{ selected: true, usage }] });

test('five-hour allowance drives the ring, with weekly-only fallback and weekly hard stop', () => {
  assert.equal(usageIndicator(state({ primary: window(20), secondary: window(80, 10080) })).key, '80');
  assert.equal(usageIndicator(state({ primary: window(80, 10080), secondary: window(20) })).key, '80');
  assert.equal(usageIndicator(state({ primary: window(80, 10080) })).key, '20');
  assert.equal(usageIndicator(state({ primary: window(20), secondary: window(100, 10080) })).key, '0');
  assert.equal(usageIndicator(state({ primary: window(99.9) })).key, '1', 'positive quota does not become exhausted');
});

test('credits replace only exhausted quota and details omit fractions', () => {
  const usage = { primary: window(100), credits: { hasCredits: true, unlimited: false, balance: 1250.99 } };
  assert.equal(usageIndicator(state(usage)).key, 'credits');
  assert.ok(usageIndicator(state(usage)).summary.includes((1250).toLocaleString() + ' credits'));
  assert.ok(!usageIndicator(state(usage)).summary.includes('1250.99'));
  usage.credits.balance = 0; assert.equal(usageIndicator(state(usage)).key, '0');
  delete usage.credits.balance; assert.equal(usageIndicator(state(usage)).key, 'credits');
  usage.credits.unlimited = true; assert.match(usageIndicator(state(usage)).summary, /Unlimited/);
  usage.primary.usedPercent = 10; assert.equal(usageIndicator(state(usage)).key, '90');
});

test('missing, expired, invalid, or unsupported quota never appears healthy', () => {
  for (const usage of [{}, { primary: window(NaN) }, { primary: window(101) }, { primary: window(20, 60) },
    { primary: { ...window(20), resetsAt: 1 } }]) assert.equal(usageIndicator(state(usage)).key, 'unknown');
  assert.equal(usageIndicator({ ...state({}), enabled: false }).key, '');
  assert.equal(usageIndicator({ ...state({}), supported: false }).key, '');
  assert.equal(usageIndicator({ ...state({}), accounts: [] }).key, '');
});

test('disabling icon colours preserves allowance, credits, unknown states, and summary text', () => {
  for (const used of [0, 25, 80, 100]) {
    const account = state({ primary: window(used) });
    const coloured = usageIndicator(account, 0), neutral = usageIndicator(account, 0, false);
    assert.equal(neutral.key, 'neutral' + (100 - used));
    assert.equal(neutral.summary, coloured.summary);
  }
  assert.equal(usageIndicator(state({ primary: window(100), credits: { hasCredits: true, balance: 10 } }), 0, false).key, 'credits');
  assert.equal(usageIndicator(state({}), 0, false).key, 'unknown');
  assert.equal(usageIndicator(undefined, 0, false).key, '');
  const setting = require('../package.json').contributes.configuration.flatMap(group => Object.entries(group.properties))
    .find(([key]) => key === 'codexNavigator.usageIconColours')[1];
  assert.equal(setting.default, true); assert.equal(setting.scope, 'application');
});

test('neutral assets keep every percentage shape and use only theme-appropriate grey', () => {
  const fs = require('node:fs'), path = require('node:path');
  const scratch = path.resolve('.codex-temp'); fs.mkdirSync(scratch, { recursive: true });
  const root = fs.mkdtempSync(path.join(scratch, 'usage-colours-'));
  try {
    fs.mkdirSync(path.join(root, 'media'));
    fs.copyFileSync(path.resolve('media/usage-credits.svg'), path.join(root, 'media/usage-credits.svg'));
    require('../tools/usage-icons.cjs').buildUsageIcons(root);
    for (const theme of ['light', 'dark']) for (let value = 0; value <= 100; value++) {
      const read = state => fs.readFileSync(path.join(root, 'dist/usage-icons', `${theme}-${state}.svg`), 'utf8');
      const coloured = read(value), neutral = read('neutral' + value);
      assert.equal(neutral, coloured.replace(/#[0-9a-f]{6}/g, theme === 'light' ? '#424242' : '#a0a0a0'));
    }
  } finally {
    assert.equal(fs.realpathSync(root), root); assert.equal(path.dirname(root), scratch);
    fs.rmSync(root, { recursive: true });
  }
});

test('title summary orders available windows before credits without inventing missing data', () => {
  const usage = { primary: window(25), secondary: window(40, 10080), credits: { hasCredits: true, unlimited: false, balance: 1250.99 } };
  assert.equal(usageIndicator(state(usage)).summary, '5h 75% · Week 60% · ' + (1250).toLocaleString() + ' credits');
  delete usage.primary;
  assert.equal(usageIndicator(state(usage)).summary, 'Week 60% · ' + (1250).toLocaleString() + ' credits');
  delete usage.credits;
  assert.equal(usageIndicator(state(usage)).summary, 'Week 60% · Credits unavailable');
  usage.secondary.resetsAt = 1;
  assert.equal(usageIndicator(state(usage)).summary, 'Week unavailable · Credits unavailable');
  assert.equal(usageIndicator({ ...state(usage), enabled: false }).summary, '');
});

test('native usage actions occupy one slot after Accounts and stay out of the command palette', () => {
  const pkg = require('../package.json'), expected = contributions();
  assert.deepEqual(expected.map(c => c.command.split('.').at(-1)), usageIndicatorStates);
  assert.deepEqual(pkg.contributes.commands.filter(c => c.command.startsWith('codexNavigator.usage.')), expected);
  const accounts = pkg.contributes.menus['view/title'].find(c => c.command === 'codexNavigator.accounts');
  assert.equal(accounts.group, 'navigation@3');
  for (const command of expected) {
    const action = pkg.contributes.menus['view/title'].find(c => c.command === command.command);
    assert.equal(action.group, 'navigation@4');
    assert.equal(action.when, `view == codexNavigator.chats && codexNavigator.accountsEnabled && codexNavigator.usageIndicator == '${command.command.split('.').at(-1)}'`);
    assert.ok(pkg.contributes.menus.commandPalette.some(c => c.command === command.command && c.when === 'false'));
  }
});
