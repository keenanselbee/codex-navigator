'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { createTestRun } = require('../tools/test-run.cjs');
const { folderKey, workFolders, readOverview, diskStats, repositoryIdentity } = require('../dist/dashboard-data');
const { ChatProfiles } = require('../dist/chat-profiles');

test('folder warnings use reported checkouts even when another worktree is unused', () => {
  const vm = require('node:vm'), nodes = new Map();
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, { addEventListener() {} });
    return nodes.get(id);
  };
  const context = vm.createContext({
    acquireVsCodeApi: () => ({ postMessage() {} }),
    document: { getElementById: node, querySelector: node, querySelectorAll: () => [], addEventListener() {} },
    window: { addEventListener() {} }, ResizeObserver: class { observe() {} },
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../media/dashboard.js'), 'utf8'), context);
  const render = (second, suggest = false) => {
    context.data = { suggest, canCreate: true, states: [{ id: 'first', branch: 'main' }, { id: 'other', branch: 'test' }] };
    context.chats = [{ id: 'a', status: 'working', folder: 'first' }, { id: 'b', status: 'waiting', folder: second }];
    vm.runInContext('currentProject=data; rows=chats; displayActivity()', context);
    return node('overlap').innerHTML;
  };
  assert.match(render('first'), /same work folder/);
  assert.doesNotMatch(node('overlap').innerHTML, /Start separate work/);
  assert.match(render('first', true), /Start separate work/);
  assert.match(render(undefined), /unverified/);
  assert.match(render('removed'), /unverified/);
  assert.equal(render('other'), '');
  assert.match(node('work').innerHTML, /main/);
});

function fixture(t) {
  const run = createTestRun(path.resolve(__dirname, '../.codex-temp'), 'dashboard-');
  t.after(() => { run.clean([]); fs.rmdirSync(run.directory); });
  return run.directory;
}

test('separate folders report both uncommitted paths and outstanding branch changes', async t => {
  const dir = fixture(t);
  const root = path.join(dir, 'main repo'), other = path.join(dir, 'linked repo');
  fs.mkdirSync(root);
  const env = { ...process.env, GIT_CONFIG_GLOBAL: path.join(dir, 'empty'), GIT_CONFIG_NOSYSTEM: '1' };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE']) delete env[key];
  const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid',
    '-c', 'core.hooksPath=' + path.join(dir, 'empty-hooks'), ...args], { cwd, env, windowsHide: true, stdio: 'pipe' });
  git(root, 'init', '-q', '-b', 'main');
  assert.equal((await workFolders(root)).selected.head, '');
  fs.writeFileSync(path.join(root, 'two words.txt'), 'initial');
  fs.writeFileSync(path.join(root, '.gitignore'), 'build/\n');
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'Start');
  git(root, 'worktree', 'add', '-qb', 'navigator/test', other);
  fs.writeFileSync(path.join(other, 'two words.txt'), 'linked');
  git(other, 'commit', '-qam', 'Change a file');
  git(root, 'worktree', 'lock', other);
  fs.writeFileSync(path.join(root, 'two words.txt'), 'different');
  for (const folder of [root, other]) {
    fs.mkdirSync(path.join(folder, 'nested'));
    fs.writeFileSync(path.join(folder, 'nested', 'a.txt'), 'shared');
  }
  const state = await workFolders(root);
  assert.equal(state.key, await repositoryIdentity(other));
  assert.equal(state.states.length, 2);
  assert.equal(state.states[1].locked, true);
  assert.equal(state.states[1].branch, 'navigator/test');
  assert.deepEqual(state.states[1].committed, ['two words.txt']);
  assert.deepEqual(state.states[1].edits, ['nested/a.txt']);
  assert.deepEqual(state.states[0].edits.sort(), ['nested/a.txt', 'two words.txt']);
  assert.equal((await workFolders(other)).selected.branch, 'navigator/test');
  await assert.rejects(repositoryIdentity(path.join(root, 'nested')));
  if (process.platform === 'win32') assert.equal(folderKey(other), folderKey(other.toUpperCase().replaceAll('\\', '/')));
  const overview = await readOverview(other, state.states[1].head);
  assert.deepEqual(overview.history.map(c => c[2]), ['Change a file', 'Start']);
  assert.deepEqual(overview.history[0][3], ['two words.txt']);
  const row = overview.files.find(f => f[0] === 'two words.txt');
  assert.equal(row[1], 6);
  assert.equal(row[3], overview.history[0][0]);
  fs.mkdirSync(path.join(root, 'build'));
  fs.writeFileSync(path.join(root, 'build', 'asset.bin'), 'ignored');
  const summary = await diskStats(root, new AbortController().signal);
  assert.equal(summary.groups.reduce((sum, group) => sum + group[2], 0), 4);
  assert.deepEqual(summary.groups.find(group => group[0] === 'build'), ['build', '.bin', 1, 7]);
  await assert.rejects(diskStats(root, AbortSignal.abort()), { name: 'AbortError' });
  git(root, 'commit', '-qam', 'Change the original too');
  const committed = await workFolders(root);
  assert.deepEqual(committed.states[0].committed, ['two words.txt']);
  assert.deepEqual(committed.states[1].committed, ['two words.txt']);
  const names = path.join(dir, 'extensionless');
  fs.mkdirSync(names);
  fs.writeFileSync(path.join(names, 'LICENSE'), 'rights');
  fs.writeFileSync(path.join(names, '.gitignore'), 'build/\n');
  const disk = await diskStats(names, new AbortController().signal);
  const view = dashboardView();
  view.load([''], 0, { files: [['.gitignore', 7], ['LICENSE', 6]], disk });
  for (const type of ['Config', 'Docs']) {
    const counts = view.run("compareBy('type',inventory()).rows").find(row => row.name === type);
    assert.equal(counts.tracked.count, 1);
    assert.equal(counts.disk.count, 1);
  }
});

test('two windows share notes, reject stale edits, and keep other repositories separate', t => {
  const dir = fixture(t), key = folderKey(dir);
  const one = new ChatProfiles(dir, 'first', dir), two = new ChatProfiles(dir, 'second', dir);
  try {
    assert.equal(one.saveNotes(key, 0, ['one\ntwo', 'three']), true);
    assert.equal(two.saveNotes(key, 0, ['stale']), false);
    assert.deepEqual(two.shared('notes:' + key), { revision: 1, notes: ['one\ntwo', 'three'] });
    assert.equal(two.saveNotes(key, 1, ['new']), true);
    assert.equal(one.shared('notes:' + key).revision, 2);
    assert.equal(one.shared('notes:' + folderKey(path.join(dir, 'other'))), undefined);
    assert.throws(() => one.saveNotes(key, 2, Array(201).fill('')));
    assert.throws(() => one.saveNotes(key, 2, ['x'.repeat(256001)]));
  } finally { one.dispose(); two.dispose(); }
});

function dashboardView() {
  const vm = require('node:vm'), nodes = new Map(), sent = [];
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, {
      children: [], set textContent(text) { this.text = text; this.children = []; },
      get textContent() { return this.text; }, append(item) { this.children.push(item); },
      addEventListener() {}, focus() {}, scrollIntoView() {}, contains() { return false; },
      close() { this.open = false; }, showModal() { this.open = true; }, querySelectorAll() { return []; },
    });
    return nodes.get(id);
  };
  const context = vm.createContext({
    acquireVsCodeApi: () => ({ postMessage: message => sent.push(structuredClone(message)) }),
    document: { getElementById: node, createElement: () => node(Symbol()), querySelector: node, querySelectorAll: () => [], addEventListener() {} },
    window: { addEventListener() {} }, ResizeObserver: class { observe() {} },
  });
  const run = source => vm.runInContext(source, context);
  for (const file of ['dashboard.js', 'dashboard-files.js']) run(fs.readFileSync(path.join(__dirname, '../media', file), 'utf8'));
  run("selected='id'; renderPrompts=flash=()=>{}; let renders=0; mapSizes=renderFiles=()=>renders++");
  const load = (notes, revision, extra = {}) => {
    context.data = { key: 'repo', states: [{ edits: [], committed: [] }], head: 'abc', notes, revision, ...extra };
    run('loadProject(data)');
  };
  sent.length = 0;
  return { node, run, load, sent };
}

test('a stale delete dialog cannot remove the note now occupying the same position', () => {
  const { load, run, node, sent } = dashboardView();
  load(['Plan tests', 'Write docs'], 1);
  run('removePrompt(0)');
  load(['Write docs'], 2);
  node('deletePrompt').onclick();
  assert.equal(sent.length, 0);
  assert.equal(run('project().prompts[0]'), 'Write docs');
  run('removePrompt(0)');
  node('deletePrompt').onclick();
  assert.deepEqual(sent[0].notes, ['']);
  assert.equal(sent[0].revision, 2);
});

test('a failed switch keeps recovery controls and an oversized draft can be shortened', () => {
  const { load, run, node, sent } = dashboardView();
  load(['First'], 1);
  run("project().prompts[0]='a'.repeat(256001); persist()");
  load(['remote'], 2);
  assert.equal(sent.length, 0);
  assert.equal(run('project().prompts[0].length'), 256001);
  run("project().prompts[0]='short'; persist()");
  assert.equal(sent[0].revision, 1);
  run("saveResult({key:'repo',edit:1,revision:1,saved:false}); selectRepo('other'); persist()");
  assert.equal(sent.length, 1);
  assert.equal(node('storage').children[0].textContent, 'Reload saved notes');
  node('storage').children[0].onclick();
  assert.match(node('dtitle').textContent, /Discard/);
});

test('newer drafts wait for their own acknowledgement and can retry a storage error', () => {
  const { load, run, sent, node } = dashboardView();
  load(['First'], 1);
  run("persist(); project().prompts[0]='Second'; persist(); selectRepo('other')");
  assert.equal(sent[1].previous, sent[0].edit);
  assert.equal(sent[2].type, 'flushNotes');
  run("saveResult({key:'repo',edit:1,revision:1,saved:true})");
  assert.equal(sent.length, 3);
  run("saveResult({key:'repo',edit:2,revision:1,saved:false,retryable:true})");
  node('storage').children[0].onclick();
  assert.deepEqual(sent[3].notes, ['Second']);
  run("selectRepo('other'); saveResult({key:'repo',edit:3,revision:1,saved:true})");
  assert.equal(sent.at(-1).type, 'select');
  assert.equal(sent.at(-1).id, 'other');
});

test('file history indexes paths and folders only when the overview changes', () => {
  const { load, run, node } = dashboardView();
  const history = [['one', '', '', ['src/ui/app.js', 'src/ui/icon.png']], ['two', '', '', ['src/other.js']]];
  load([''], 0, { history });
  assert.match(run("trace('src/')"), /2 of the last/);
  assert.match(run("trace('src/ui/')"), /1 of the last/);
  assert.match(run("trace('src/ui/app.js')"), /1 of the last/);
  assert.match(run("trace('src/app.js')"), /0 of the last/);
  load(['Updated'], 1, { history });
  assert.equal(run('renders'), 2);
  assert.equal(run('project().prompts[0]'), 'Updated');
  load(['Updated'], 1, { overviewUnavailable: true });
  assert.equal(node('files').hidden, true);
  assert.equal(node('problem').hidden, true);
  assert.equal(node('jump').disabled, false);
  load(['Updated'], 1, { history });
  assert.equal(node('files').hidden, false);
});

function dashboardHost(root, profiles) {
  const vm = require('node:vm'), exports = {}, sent = [];
  const data = require('../dist/dashboard-data');
  const folder = { root, head: 'abc', edits: [], committed: [] };
  vm.runInNewContext(fs.readFileSync(require.resolve('../dist/dashboard'), 'utf8'), {
    exports, setTimeout, clearTimeout, clearInterval,
    require: name => name === 'vscode' ? { workspace: { isTrusted: true, getConfiguration: () => ({ get: () => false }) } }
      : name === './dashboard-data' ? { ...data, workFolders: async () => ({ key: folderKey(root), selected: folder, states: [folder] }),
        readOverview: async () => { throw Error('maxBuffer'); } }
      : name === './routing' ? { async *readRoutingSnapshots() {} }
      : name === './routing-config' ? { readProfiles: async () => [], selectProfile: () => undefined }
      : name === './chat-sidebar' ? {} : require(name),
  });
  const state = { get: () => undefined };
  const host = new exports.Dashboard({ workspaceState: state, globalState: state }, root, profiles,
    () => [{ rootUri: { scheme: 'file', fsPath: root } }], () => 'Repo', () => [], () => {});
  host.send = message => sent.push(message);
  return { host, sent };
}

test('Git output limits leave notes usable, rapid edits batch, and closing flushes the last draft', async t => {
  const dir = fixture(t), key = folderKey(dir), store = new ChatProfiles(dir, 'one', dir);
  const { host, sent } = dashboardHost(dir, store);
  const edit = (number, text, previous) => host.receive({ type: 'notes', id: key, key, revision: 0, edit: number, previous, notes: [text] });
  try {
    await host.load(new AbortController().signal);
    const result = sent.find(message => message.type === 'data');
    assert.equal(result.overviewUnavailable, true);
    assert.equal(result.revision, 0);
    assert.ok(sent.some(message => message.type === 'activity'));
    await edit(1, 'a'); await edit(2, 'ab', 1);
    assert.equal(store.shared('notes:' + key), undefined);
    await host.receive({ type: 'flushNotes' });
    assert.deepEqual(store.shared('notes:' + key), { revision: 1, notes: ['ab'] });
    await edit(3, 'abc', 2);
    host.dispose();
    assert.deepEqual(store.shared('notes:' + key), { revision: 2, notes: ['abc'] });
  } finally { host.dispose(); store.dispose(); }
});

test('a separate window saving during a batch wins the SQLite revision check', async t => {
  const dir = fixture(t), key = folderKey(dir), store = new ChatProfiles(dir, 'one', dir);
  const { host, sent } = dashboardHost(dir, store);
  try {
    await host.load(new AbortController().signal);
    const edit = { type: 'notes', id: key, key, revision: 0, edit: 1, notes: ['local'] };
    await host.receive(edit);
    store.saveNotes(key, 0, ['remote']);
    await host.receive({ type: 'flushNotes' });
    assert.equal(sent.at(-1).saved, false);
    await host.receive({ ...edit, edit: 2, previous: 1 });
    assert.equal(sent.at(-1).saved, false);
    assert.deepEqual(store.shared('notes:' + key).notes, ['remote']);
  } finally { host.dispose(); store.dispose(); }
});
