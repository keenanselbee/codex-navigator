'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { prepareAgentHelper, installAgentHelper, prepareLabelHelper, labelHelperStatus } = require('../dist/agent-helper');

test('Unix guidance preserves backticks inside Markdown code spans without writing files', () => {
  const vm = require('node:vm');
  for (const platformName of ['darwin', 'linux']) {
    const platform = {}, helper = {};
    vm.runInNewContext(fs.readFileSync(require.resolve('../dist/platform'), 'utf8'), {
      exports: platform, process: { platform: platformName, arch: 'arm64' }, require: name => name === 'node:path' ? path.posix : require(name),
    });
    vm.runInNewContext(fs.readFileSync(require.resolve('../dist/agent-helper'), 'utf8'), {
      exports: helper, __dirname: '/extension/dist', Buffer,
      require: name => name === 'node:fs' ? { lstatSync: () => undefined, readFileSync: () => Buffer.from('fixture') }
        : name === 'node:path' ? path.posix : name === './platform' ? platform : name === './scope-store' ? {} : require(name),
    });
    const home = '/Users/one`two``three';
    for (const plan of [helper.prepareAgentHelper(home), helper.prepareLabelHelper(home)]) {
      const match = plan.after.match(/run (`+) (node .+?) \1\./);
      assert.ok(match, 'entire command occupies one Markdown code span');
      assert.equal(match[1], '```'); assert.ok(match[2].includes(home));
      assert.ok(!match[2].includes('```'), 'delimiter is longer than any run in the command');
    }
  }
});

test('quoted, inline, indented, and fenced examples never confer block ownership', t => {
  const { home, file } = temporaryHome(t);
  const examples = ['codex-navigator', 'codex-navigator-labels'].flatMap(name => {
    const open = '<!-- ' + name + ':start -->', close = '<!-- ' + name + ':end -->';
    return ['Example ' + open + ' here', 'Keep this.', 'End with ' + close + '.',
      '> ' + open, '> Owner quotation', '> ' + close,
      '    ' + open, '    Example', '    ' + close,
      '~~~md', open, 'Keep my example.', close, '~~~',
      '  ````markdown', '```', open, 'Keep this too.', close, '  ````'];
  }).join('\r\n');
  fs.writeFileSync(file, examples);
  assert.equal(labelHelperStatus(home).present, false);
  assert.equal(prepareAgentHelper(home).present, false);
  assert.equal(prepareLabelHelper(home, false).after, examples);
  installAgentHelper(prepareLabelHelper(home));
  assert.equal(labelHelperStatus(home).installed, true);
  installAgentHelper(prepareLabelHelper(home, false));
  assert.equal(fs.readFileSync(file, 'utf8'), examples);
  installAgentHelper(prepareAgentHelper(home));
  assert.ok(fs.readFileSync(file, 'utf8').startsWith(examples));
  assert.equal(prepareAgentHelper(home).before, prepareAgentHelper(home).after);
});

test('standalone markers around examples or unknown content never authorize replacement', t => {
  const { home, file } = temporaryHome(t);
  for (const prepare of [prepareAgentHelper, prepareLabelHelper]) {
    const generated = prepare(home).after;
    for (const [start, end] of [['<pre>', '</pre>'], ['<textarea>', '</textarea>'], ['`', '`'], ['', '']]) {
      const input = start + '\n' + generated.replace(/## Codex Navigator[\s\S]*?(?=<!--)/, 'My example\n') + end;
      fs.writeFileSync(file, input);
      for (const preview of [prepareAgentHelper, prepareLabelHelper, root => prepareLabelHelper(root, false)]) {
        assert.throws(() => preview(home), /Ambiguous/);
      }
      assert.equal(fs.readFileSync(file, 'utf8'), input);
    }
    fs.writeFileSync(file, generated.replace(/\n<!--/, '\n- User addition\n<!--'));
    assert.throws(() => prepare(home), /Ambiguous/);
    fs.writeFileSync(file, '');
  }
  assert.deepEqual(fs.readdirSync(home), ['AGENTS.md']);
});

test('a full generated block inside a literal example never counts as installed', t => {
  const { home, file } = temporaryHome(t);
  const blocks = [prepareAgentHelper(home).after, prepareLabelHelper(home).after];
  for (const block of blocks) {
    for (const [open, close] of [['<pre>', '</pre>'], ['<PRE class="x">', '</PRE>'],
      ['<textarea>', '</textarea>'], ['Start ``', '`` end'], ['<!--', '-->']]) {
      const example = open + '\n' + block + close;
      fs.writeFileSync(file, example);
      for (const preview of [prepareAgentHelper, prepareLabelHelper, labelHelperStatus, root => prepareLabelHelper(root, false)]) {
        assert.throws(() => preview(home), /Ambiguous/);
      }
      assert.equal(fs.readFileSync(file, 'utf8'), example);
    }
  }
  assert.deepEqual(fs.readdirSync(home), ['AGENTS.md']);
});

test('later edits above reporting guidance retain their line endings on removal', t => {
  const { home, file } = temporaryHome(t);
  fs.writeFileSync(file, 'Rules without final newline');
  installAgentHelper(prepareLabelHelper(home));
  const installed = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, 'Added by user\n' + installed);
  installAgentHelper(prepareLabelHelper(home, false));
  assert.equal(fs.readFileSync(file, 'utf8'), 'Added by user\nRules without final newline');
});

test('an unclosed example cannot hide newly appended guidance', t => {
  const { home, file } = temporaryHome(t);
  fs.writeFileSync(file, '~~~md\n<!-- codex-navigator:start -->');
  for (const prepare of [prepareAgentHelper, prepareLabelHelper]) assert.throws(() => prepare(home), /fence/);
  assert.deepEqual(fs.readdirSync(home), ['AGENTS.md']);
});

test('repeated reporting cycles restore exact original line endings and whitespace', t => {
  const { home, file } = temporaryHome(t);
  for (const text of ['', 'User rules', '\uFEFFRules  ', '\n\n', 'Rules\n', 'Rules\n\n\n',
    'Rules\r\n', 'Rules\r\n\r\n', 'Use `<pre>` here.\n', '<pre>Example</pre>\n', 'First\r\nLast\t  ', '\uFEFFUser rules\n']) {
    fs.writeFileSync(file, text);
    for (let cycle = 0; cycle < 3; cycle++) {
      installAgentHelper(prepareLabelHelper(home));
      assert.equal(labelHelperStatus(home).installed, true);
      installAgentHelper(prepareLabelHelper(home, false));
      assert.equal(fs.readFileSync(file, 'utf8'), text);
    }
  }
});

test('removal leaves legacy surroundings intact and detects reactivated base guidance', t => {
  const { home, file } = temporaryHome(t);
  const prefix = 'User rules\r\n\r\n', suffix = '\r\n\r\nMore rules  ';
  const old = '<!-- codex-navigator-labels:start -->\n## Codex Navigator automatic labels\n\nFor local VS Code chats, main agent only. After identifying or changing repository focus, run ` node "C:/codex-navigator/report-scope.js" "<primary Git root>" "<optional related Git root>" `.\n<!-- codex-navigator-labels:end -->';
  fs.writeFileSync(file, prefix + old + suffix);
  installAgentHelper(prepareLabelHelper(home));
  const base = fs.readFileSync(file, 'utf8');
  const override = path.join(home, 'AGENTS.override.md');
  fs.writeFileSync(override, old);
  installAgentHelper(prepareLabelHelper(home, false));
  assert.equal(fs.readFileSync(override, 'utf8'), '');
  assert.equal(fs.readFileSync(file, 'utf8'), base);
  assert.equal(labelHelperStatus(home).instructions, file);
  assert.equal(labelHelperStatus(home).present, true);
  installAgentHelper(prepareLabelHelper(home, false));
  assert.equal(fs.readFileSync(file, 'utf8'), prefix + suffix);
});

test('setup preview makes no writes and refuses instruction changes before installation', t => {
  const root = fs.mkdtempSync(path.join(__dirname, '..', '.codex-temp', 'helper-preview-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const instructions = path.join(root, 'AGENTS.md');
  fs.writeFileSync(instructions, 'User rules\n');
  const plan = prepareAgentHelper(root);
  assert.deepEqual(fs.readdirSync(root), ['AGENTS.md']);
  assert.equal(fs.readFileSync(instructions, 'utf8'), 'User rules\n');
  fs.writeFileSync(instructions, 'Edited while reviewing\n');
  assert.throws(() => installAgentHelper(plan), /changed during setup/);
  assert.equal(fs.readFileSync(instructions, 'utf8'), 'Edited while reviewing\n');
  assert.ok(!fs.existsSync(path.join(root, 'codex-navigator')));
  const second = prepareAgentHelper(root);
  fs.writeFileSync(path.join(root, 'AGENTS.override.md'), 'New effective override\n');
  assert.throws(() => installAgentHelper(second), /changed during setup/);
});

test('setup rejects malformed markers without installing helper files', t => {
  const root = fs.mkdtempSync(path.join(__dirname, '..', '.codex-temp', 'helper-markers-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const content of [
    '<!-- codex-navigator:start -->',
    '<!-- codex-navigator:end -->\n<!-- codex-navigator:start -->',
    '<!-- codex-navigator:start --><!-- codex-navigator:end -->'.repeat(2),
  ]) {
    fs.writeFileSync(path.join(root, 'AGENTS.md'), content);
    assert.throws(() => prepareAgentHelper(root), /Ambiguous/);
    assert.ok(!fs.existsSync(path.join(root, 'codex-navigator')));
    assert.equal(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), content);
  }
});

test('one-time setup preserves instructions, uses the effective override, and is idempotent', t => {
  const root = fs.mkdtempSync(path.join(__dirname, '..', '.codex-temp', 'helper-install-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'AGENTS.md'), 'Original global rules\n');
  fs.writeFileSync(path.join(root, 'AGENTS.override.md'), 'Active override rules\n');
  const install = () => JSON.parse(execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'install-agent-helper.cjs'), root], { encoding: 'utf8', windowsHide: true }));
  assert.equal(install().changed, true);
  assert.equal(install().changed, false);
  assert.equal(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), 'Original global rules\n');
  const override = fs.readFileSync(path.join(root, 'AGENTS.override.md'), 'utf8');
  assert.ok(override.startsWith('Active override rules'));
  assert.equal(override.split('<!-- codex-navigator:start -->').length, 2);
  assert.equal(fs.readFileSync(path.join(root, 'codex-navigator', 'AGENTS.override.md.before-setup'), 'utf8'), 'Active override rules\n');
  assert.ok(fs.existsSync(path.join(root, 'codex-navigator', 'report-scope.js')));
});

test('upgrading guidance keeps surrounding user rules and installs recovery separately', t => {
  const root = fs.mkdtempSync(path.join(__dirname, '..', '.codex-temp', 'helper-upgrade-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const instructions = path.join(root, 'AGENTS.md');
  const prefix = '# My rules\r\n\r\nKeep this exactly.\r\n';
  const suffix = '\r\n\r\n## More rules\r\nKeep these too.\r\n';
  const before = prefix + '<!-- codex-navigator:start -->\n## Codex Navigator project instructions\n\nFor local VS Code chats, main agent only. Never override CODEX_THREAD_ID.\n\n- Before project work or focus changes, run ` node "C:/codex-navigator/routing.js" --target "<exact Git root>" `. Old detailed routing guidance.\n<!-- codex-navigator:end -->' + suffix;
  fs.writeFileSync(instructions, before);
  const plan = prepareAgentHelper(root);
  assert.equal(fs.existsSync(path.join(root, 'codex-navigator')), false);
  installAgentHelper(plan);
  const after = fs.readFileSync(instructions, 'utf8');
  assert.ok(after.startsWith(prefix) && after.endsWith(suffix));
  assert.ok(!after.includes('Old detailed'));
  assert.ok(after.includes(path.join(root, 'codex-navigator', 'fallback.md')));
  assert.equal(fs.readFileSync(path.join(root, 'codex-navigator', 'AGENTS.md.before-setup'), 'utf8'), before);
  const fallback = path.join(root, 'codex-navigator', 'fallback.md');
  const contents = fs.readFileSync(fallback, 'utf8');
  assert.ok(contents.includes('deepest matching scope') && contents.includes('Equally specific profiles must agree'));
  assert.ok(contents.includes('enabled: false') && contents.includes('ordinary project instruction discovery'));
  fs.unlinkSync(fallback);
  assert.equal(installAgentHelper(prepareAgentHelper(root)).changed, false);
  assert.equal(fs.readFileSync(fallback, 'utf8'), contents, 're-running setup repairs a missing fallback guide');
  assert.equal(fs.readFileSync(instructions, 'utf8'), after);
  assert.equal(fs.readFileSync(path.join(root, 'codex-navigator', 'AGENTS.md.before-setup'), 'utf8'), before);
});

test('labels install independently, preserve routing and user rules, and can be removed separately', t => {
  const home = fs.mkdtempSync(path.join(__dirname, '..', '.codex-temp', 'labels-install-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const file = path.join(home, 'AGENTS.md'); fs.writeFileSync(file, 'My rules\n');
  installAgentHelper(prepareLabelHelper(home));
  let text = fs.readFileSync(file, 'utf8');
  assert.ok(text.startsWith('My rules')); assert.ok(!text.includes('codex-navigator:start'));
  assert.ok(text.includes('acknowledgement-only')); assert.ok(!fs.existsSync(path.join(home,'codex-navigator/routing.js')));
  assert.equal(labelHelperStatus(home).installed,true);
  assert.equal(installAgentHelper(prepareLabelHelper(home)).changed,false);
  installAgentHelper(prepareAgentHelper(home));
  text = fs.readFileSync(file, 'utf8');
  const routing = text.slice(text.indexOf('<!-- codex-navigator:start -->'));
  assert.ok(!routing.includes('After identifying/changing scope'));
  installAgentHelper(prepareLabelHelper(home,false));
  text = fs.readFileSync(file, 'utf8');
  assert.ok(!text.includes('codex-navigator-labels:start')); assert.ok(text.endsWith(routing));
  assert.equal(labelHelperStatus(home).installed,false);
});

test('label setup refuses malformed owned markers and detects missing installed files', t => {
  const home = fs.mkdtempSync(path.join(__dirname, '..', '.codex-temp', 'labels-markers-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const file = path.join(home, 'AGENTS.md');
  fs.writeFileSync(file, '<!-- codex-navigator-labels:start -->');
  assert.throws(() => prepareLabelHelper(home), /Ambiguous/);
  assert.throws(() => prepareLabelHelper(home,false), /Ambiguous/);
  assert.equal(fs.existsSync(path.join(home,'codex-navigator')),false);
  fs.writeFileSync(file, ''); installAgentHelper(prepareLabelHelper(home));
  fs.unlinkSync(path.join(home,'codex-navigator/report-scope.js'));
  assert.equal(labelHelperStatus(home).installed,false);
});

function temporaryHome(t) {
  const home = fs.mkdtempSync(path.join(__dirname, '..', '.codex-temp', 'managed-instructions-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return { home, file: path.join(home, 'AGENTS.md') };
}

test('both setup actions reject overlapping, nested, and broken blocks before writing', t => {
  const { home, file } = temporaryHome(t);
  const a = '<!-- codex-navigator:start -->', b = '<!-- codex-navigator:end -->';
  const c = '<!-- codex-navigator-labels:start -->', d = '<!-- codex-navigator-labels:end -->';
  for (const markers of [[a,c,b,d], [c,a,d,b], [a,c,d,b], [c,a,b,d], [a,b,c], [c,d,b], [c,d,c,d]]) {
    const input = markers.join('\nOwner text\n');
    fs.writeFileSync(file, input);
    for (const preview of [prepareAgentHelper, prepareLabelHelper, root => prepareLabelHelper(root, false)]) {
      assert.throws(() => preview(home), /Ambiguous/);
    }
    assert.equal(fs.readFileSync(file, 'utf8'), input);
    assert.deepEqual(fs.readdirSync(home), ['AGENTS.md']);
  }
});

test('first install, repair, and disable preserve owner bytes and the independent block', t => {
  const { home, file } = temporaryHome(t);
  const owner = '\uFEFFOwner text  \r\n\r\n\t  ';
  fs.writeFileSync(file, owner);
  installAgentHelper(prepareAgentHelper(home));
  const routing = fs.readFileSync(file, 'utf8');
  assert.ok(routing.startsWith(owner));
  assert.match(routing, /separately for each repository/);
  assert.match(routing, /newly relevant directory.*--file/);
  installAgentHelper(prepareLabelHelper(home));
  const current = fs.readFileSync(file, 'utf8');
  assert.ok(current.startsWith(routing));
  assert.ok(!current.replaceAll('\r\n', '').includes('\n'));
  assert.match(current, /Skip reports for read-only tasks/);
  fs.writeFileSync(file, current.replace('Respect fixed labels.', 'Old guidance.') + 'User suffix  ');
  assert.equal(labelHelperStatus(home).installed, false);
  assert.equal(labelHelperStatus(home).present, true);
  assert.equal(prepareAgentHelper(home).after, fs.readFileSync(file, 'utf8'));
  installAgentHelper(prepareLabelHelper(home));
  assert.equal(fs.readFileSync(file, 'utf8'), current + 'User suffix  ');
  assert.equal(labelHelperStatus(home).installed, true);
  assert.equal(installAgentHelper(prepareLabelHelper(home)).changed, false);
  installAgentHelper(prepareLabelHelper(home, false));
  assert.ok(fs.readFileSync(file, 'utf8').startsWith(routing));
  assert.ok(fs.readFileSync(file, 'utf8').endsWith('User suffix  '));
  assert.equal(fs.readFileSync(path.join(home,'codex-navigator','AGENTS.md.before-setup'),'utf8'), owner);
});

test('overlapping setup cannot replace another feature between snapshot check and publication', t => {
  const { home, file } = temporaryHome(t);
  fs.writeFileSync(file, 'Keep my rules\n');
  const labels = prepareLabelHelper(home), routing = prepareAgentHelper(home);
  const rename = fs.renameSync;
  let attempted = false;
  const mock = t.mock.method(fs, 'renameSync', (from, to) => {
    if (to === labels.target && !attempted) {
      attempted = true;
      const install = path.join(__dirname, '..', 'tools', 'install-agent-helper.cjs');
      assert.throws(() => execFileSync(process.execPath, [install, home],
        { windowsHide: true, stdio: 'pipe', timeout: 10000 }), /another window/);
    }
    rename(from, to);
  });
  installAgentHelper(labels);
  mock.mock.restore();
  assert.ok(attempted);
  assert.throws(() => installAgentHelper(routing), /changed during setup/);
  installAgentHelper(prepareAgentHelper(home));
  assert.equal(labelHelperStatus(home).installed, true);
  assert.ok(prepareAgentHelper(home).present);
  assert.ok(fs.readFileSync(file, 'utf8').startsWith('Keep my rules\n'));
});

test('setup reports an external edit before returning success and leaves the edit alone', t => {
  const { home, file } = temporaryHome(t);
  const plan = prepareLabelHelper(home), rename = fs.renameSync;
  t.mock.method(fs, 'renameSync', (from, to) => {
    rename(from, to);
    if (to === plan.target) fs.appendFileSync(file, 'External edit\n');
  });
  assert.throws(() => installAgentHelper(plan), /changed during setup/);
  assert.equal(fs.readFileSync(file, 'utf8'), plan.after + 'External edit\n');
});

test('an interrupted dependency upgrade preserves the working entry point until retry', t => {
  const { prepareReservationHelper } = require('../dist/agent-helper');
  for (const prepare of [prepareLabelHelper, prepareAgentHelper, prepareReservationHelper]) {
    const { home, file } = temporaryHome(t);
    const plan = prepare(home);
    fs.mkdirSync(plan.destination);
    const entry = prepare === prepareAgentHelper ? path.join(plan.destination, 'routing.js') : plan.helper;
    const dependency = path.join(plan.destination, 'scope-store.js');
    fs.writeFileSync(file, 'My rules\n');
    fs.writeFileSync(dependency, 'exports.SessionIndex = class { get() { return "original"; } };');
    fs.writeFileSync(entry, 'console.log(new (require("./scope-store").SessionIndex)().get());');
    const rename = fs.renameSync;
    const mock = t.mock.method(fs, 'renameSync', (from, to) => {
      if (to === dependency) throw Error('Dependency locked');
      rename(from, to);
    });
    assert.throws(() => installAgentHelper(prepare(home)), /Dependency locked/);
    mock.mock.restore();
    assert.equal(fs.readFileSync(file, 'utf8'), 'My rules\n');
    assert.equal(execFileSync(process.execPath, [entry], { encoding: 'utf8', windowsHide: true }).trim(), 'original');
    installAgentHelper(prepare(home));
    assert.equal(typeof require(dependency).SessionIndex.lookup, 'function');
    assert.ok(prepare(home).present);
  }
});

test('setup detects a dependency changed while publishing guidance', t => {
  const { home } = temporaryHome(t);
  const plan = prepareLabelHelper(home);
  const rename = fs.renameSync;
  const mock = t.mock.method(fs, 'renameSync', (from, to) => {
    rename(from, to);
    if (to === plan.target) fs.writeFileSync(path.join(plan.destination, 'scope-store.js'), 'changed');
  });
  assert.throws(() => installAgentHelper(plan), /Helper changed during setup/);
  mock.mock.restore();
  assert.equal(labelHelperStatus(home).installed, false);
  installAgentHelper(prepareLabelHelper(home));
  assert.equal(labelHelperStatus(home).installed, true);
});

test('failed publication leaves instructions intact and explicit retry repairs setup', t => {
  const { home, file } = temporaryHome(t);
  fs.writeFileSync(file, 'Owner rules');
  const plan = prepareLabelHelper(home);
  const rename = fs.renameSync;
  const mock = t.mock.method(fs, 'renameSync', (from, to) => {
    if (to === plan.target) throw Error('Simulated publication failure');
    rename(from, to);
  });
  assert.throws(() => installAgentHelper(plan), /publication failure/);
  mock.mock.restore();
  assert.equal(fs.readFileSync(file, 'utf8'), 'Owner rules');
  assert.ok(!fs.readdirSync(home).some(name => name.endsWith('.pending')));
  installAgentHelper(prepareLabelHelper(home));
  assert.equal(labelHelperStatus(home).installed, true);
});

test('setup preserves a linked global file and refuses a missing link target', t => {
  const { home, file } = temporaryHome(t);
  const target = path.join(home, 'rules.md');
  fs.writeFileSync(target, 'Owner rules');
  try { fs.symlinkSync(target, file, 'file'); }
  catch (error) {
    if (error.code === 'EPERM') return t.skip('Creating file symlinks is unavailable');
    throw error;
  }
  installAgentHelper(prepareLabelHelper(home));
  assert.ok(fs.lstatSync(file).isSymbolicLink());
  assert.match(fs.readFileSync(target, 'utf8'), /Owner rules/);
  fs.unlinkSync(target);
  assert.throws(() => prepareAgentHelper(home), /ENOENT/);
  assert.ok(fs.lstatSync(file).isSymbolicLink());
});
