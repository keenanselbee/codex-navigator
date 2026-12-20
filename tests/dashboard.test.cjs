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
  context.data.root = 'linked';
  context.data.states[1].root = 'linked';
  context.data.states[1].reservation = { title: '<chat>', generation: 'review' };
  vm.runInContext('currentProject=data; rows=[]; displayActivity()', context);
  assert.match(node('overlap').innerHTML, /Folder reserved by &lt;chat&gt;/);
  assert.match(node('overlap').innerHTML, /Prepare separate folder/);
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

const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

test('TODO images are repository-local, revision checked, bounded, and removed with the last reference', t => {
  const dir = fixture(t), key = folderKey(dir), other = folderKey(path.join(dir, 'other'));
  const id = 'a'.repeat(32), second = 'b'.repeat(32);
  const store = new ChatProfiles(dir, 'one', dir);
  try {
    assert.ok(store.saveNotes(key, 0, ['text', ''], [[], [id]], [{ id, bytes: pixel }]));
    assert.deepEqual(store.shared('notes:' + key), { revision: 1, notes: ['text', ''], images: [[], [id]] });
    assert.equal(store.noteImage(other, id), undefined);
    assert.equal(store.saveNotes(key, 0, ['stale']), false);
    assert.throws(() => store.saveNotes(other, 0, [''], [[id]]), /Missing/);
    assert.throws(() => store.saveNotes(key, 1, [''], [[id, id]]), /references/);
    assert.throws(() => store.saveNotes(key, 1, [''], [[id]], [{ id, bytes: pixel }]), /Invalid/);
    assert.throws(() => store.saveNotes(key, 1, [''], [[], []]), /attachments/);
    const huge = Buffer.from(pixel);
    huge.writeUInt32BE(8193, 16);
    for (const bytes of [Buffer.from('<svg/>'), huge, Buffer.alloc(8 * 1024 * 1024 + 1)]) {
      assert.throws(() => store.saveNotes(key, 1, [''], [[second]], [{ id: second, bytes }]), /Invalid/);
    }
    // The failed replacements must also roll back removal of the old picture.
    assert.deepEqual(Buffer.from(store.noteImage(key, id)), pixel);
    assert.ok(store.saveNotes(key, 1, [''], [[id]]));
    assert.ok(store.saveNotes(key, 2, ['']));
    assert.equal(store.noteImage(key, id), undefined);
    assert.deepEqual(store.shared('notes:' + key), { revision: 3, notes: [''] });
  } finally { store.dispose(); }
});

const { localChanges, captureChanges, applyChanges } = require('../dist/worktree-copy');

test('working-state copies preserve both edit layers, deletions, and untracked files without changing the original', async t => {
  const dir = fixture(t), root = path.join(dir, 'source repo'), target = path.join(dir, 'new repo');
  const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid',
    '-c', 'core.hooksPath=' + path.join(dir, 'empty-hooks'), ...args], { cwd, windowsHide: true, stdio: 'pipe',
    env: { ...process.env, GIT_CONFIG_GLOBAL: path.join(dir, 'empty'), GIT_CONFIG_NOSYSTEM: '1' } });
  const name = 'test file \u03c0.txt';
  fs.mkdirSync(root);
  git(root, 'init', '-q', '-b', 'main');
  for (const file of [name, 'erase', 'before', 'binary']) fs.writeFileSync(path.join(root, file), 'original\n');
  fs.writeFileSync(path.join(root, '.gitignore'), '.env\n');
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'Start');
  const head = git(root, 'rev-parse', 'HEAD').toString().trim();
  assert.equal((await localChanges(root)).raw, '');
  fs.writeFileSync(path.join(root, name), 'staged\n');
  git(root, 'mv', 'before', 'after');
  fs.writeFileSync(path.join(root, 'binary'), Buffer.from([0, 42, 0xff]));
  git(root, 'add', '.');
  fs.unlinkSync(path.join(root, 'erase'));
  fs.writeFileSync(path.join(root, name), 'working\n');
  fs.writeFileSync(path.join(root, 'binary'), Buffer.from([0, 77, 0xff]));
  fs.mkdirSync(path.join(root, 'new'));
  fs.writeFileSync(path.join(root, 'new', 'pixel.bin'), pixel);
  fs.writeFileSync(path.join(root, '.env'), 'local only');
  const before = await localChanges(root);
  assert.equal(before.tracked, 5);
  assert.deepEqual(before.untracked, ['new/pixel.bin']);
  const snapshot = await captureChanges(root, head, before);
  git(root, 'worktree', 'add', '-qb', 'navigator/copy', target, head);
  assert.equal((await localChanges(target)).raw, '');
  assert.equal(fs.existsSync(path.join(target, 'new')), false);
  await applyChanges(target, snapshot);
  assert.deepEqual(await localChanges(target), before);
  for (const args of [['diff'], ['diff', '--cached'], ['rev-parse', 'HEAD']]) {
    assert.deepEqual(git(target, ...args), git(root, ...args));
  }
  for (const file of [name, 'binary', 'after', 'new/pixel.bin']) {
    assert.deepEqual(fs.readFileSync(path.join(target, file)), fs.readFileSync(path.join(root, file)));
  }
  assert.equal(fs.existsSync(path.join(target, '.env')), false);
  assert.equal(fs.existsSync(path.join(target, 'erase')), false);
  assert.deepEqual(await localChanges(root), before);
  assert.equal(git(root, 'stash', 'list').length, 0);
  await assert.rejects(applyChanges(target, snapshot), /destination/);
  await assert.rejects(applyChanges(root, snapshot), /destination/);
  fs.writeFileSync(path.join(root, 'extra'), 'late change');
  await assert.rejects(captureChanges(root, head, before), /Changed source/);
});

test('worktree copy does not follow untracked folder links or overwrite ignored files', async t => {
  const dir = fixture(t), root = path.join(dir, 'repo'), other = path.join(dir, 'other'), outside = path.join(dir, 'outside');
  for (const d of [root, outside]) fs.mkdirSync(d);
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid',
    '-c', 'core.hooksPath=' + path.join(dir, 'empty-hooks'), ...args], { cwd: root, windowsHide: true, stdio: 'pipe',
    env: { ...process.env, GIT_CONFIG_GLOBAL: path.join(dir, 'empty'), GIT_CONFIG_NOSYSTEM: '1' } });
  git('init', '-q', '-b', 'main');
  git('commit', '--allow-empty', '-qm', 'Start');
  const head = git('rev-parse', 'HEAD').toString().trim();
  git('worktree', 'add', '-qb', 'navigator/test', other, head);
  fs.mkdirSync(path.join(root, 'sample'));
  fs.writeFileSync(path.join(root, 'sample', 'file'), 'source');
  const snapshot = await captureChanges(root, head, await localChanges(root));
  fs.appendFileSync(path.join(root, '.git', 'info', 'exclude'), '\nsample\n');
  const link = path.join(other, 'sample');
  fs.symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir');
  try { await assert.rejects(applyChanges(other, snapshot), /parent/); }
  finally { fs.unlinkSync(link); }
  assert.deepEqual(fs.readdirSync(outside), []);
  fs.mkdirSync(link);
  fs.writeFileSync(path.join(link, 'file'), 'existing');
  await assert.rejects(applyChanges(other, snapshot), { code: 'EEXIST' });
  assert.equal(fs.readFileSync(path.join(link, 'file'), 'utf8'), 'existing');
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
  for (const file of ['dashboard.js', 'dashboard-images.js', 'dashboard-files.js']) run(fs.readFileSync(path.join(__dirname, '../media', file), 'utf8'));
  run("selected='id'; renderPrompts=flash=()=>{}; let renders=0; mapSizes=renderFiles=()=>renders++");
  const load = (notes, revision, extra = {}) => {
    context.data = { key: 'repo', states: [{ edits: [], committed: [] }], head: 'abc', notes, revision, ...extra };
    run('loadProject(data)');
  };
  sent.length = 0;
  return { node, run, load, sent };
}

test('Work folders offers review for a missing reservation and removes it on refresh', () => {
  const { load, run, node } = dashboardView();
  const states = [{ id: 'current', head: 'abc', edits: [], committed: [], root: 'main' }];
  load([''], 0, { states, missingReservations: [{ id: 'absent', generation: 'hash', title: '<task>', started: 1 }] });
  run('displayActivity(); foldersDialog()');
  assert.match(node('overlap').innerHTML, /missing work folder/i);
  assert.match(node('dcontent').innerHTML, /&lt;task&gt;/);
  assert.match(node('dcontent').innerHTML, /clearReservation:absent:hash/);
  load([''], 0, { states, missingReservations: [{ id: 'reused', generation: 'claim', started: 1,
    replaced: { folder: 'current', root: '<new folder>' } }] });
  run('displayActivity(); foldersDialog()');
  assert.match(node('dcontent').innerHTML, /Work folder path reused/);
  assert.match(node('dcontent').innerHTML, /&lt;new folder&gt;/);
  assert.match(node('dcontent').innerHTML, /clearReservation:reused:claim/);
  assert.doesNotMatch(node('dcontent').innerHTML, /Use this folder/);
  assert.doesNotMatch(node('overlap').innerHTML, /missing work folder/i);
  load([''], 0, { states, reservationError: true });
  run('foldersDialog()');
  assert.doesNotMatch(node('dcontent').innerHTML, /Use this folder/);
  load([''], 0, { states, missingReservations: [] });
  run('displayActivity(); foldersDialog()');
  assert.doesNotMatch(node('overlap').innerHTML, /missing work folder/i);
  assert.doesNotMatch(node('dcontent').innerHTML, /clearReservation/);
  assert.match(node('dcontent').innerHTML, /Use this folder/);
});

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
      : name === './work-reservation' ? require('../dist/work-reservation')
      : name === './worktree-copy' ? require('../dist/worktree-copy')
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

test('dashboard persists only valid split proportions and restores workspace defaults on reset', async () => {
  const { host } = dashboardHost('repo', {});
  const state = new Map();
  host.context.workspaceState = {
    get: key => state.get(key),
    update: (key, value) => value === undefined ? state.delete(key) : state.set(key, structuredClone(value)),
  };
  await host.receive({ type: 'layout', sizes: { history: 0.4, todo: 0.3, activity: 0.55, extra: 'ignored' } });
  assert.deepEqual(state.get('dashboard.layout'), { history: 0.4, todo: 0.3, activity: 0.55 });
  await host.receive({ type: 'layout', sizes: { todo: '0.5', activity: Infinity, history: 0.65 } });
  assert.deepEqual(state.get('dashboard.layout'), { history: 0.65 });
  await host.receive({ type: 'layout', sizes: {} });
  assert.equal(state.size, 0);
  await host.receive({ type: 'layout', sizes: { activity: 0, history: -0.1, todo: 1 } });
  assert.equal(state.size, 0);
});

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

test('typing immediately after pasting sends pixels once and does not lose the image on flush', async t => {
  const dir = fixture(t), key = folderKey(dir), store = new ChatProfiles(dir, 'one', dir);
  const { host, sent } = dashboardHost(dir, store);
  const web = dashboardView(), imageId = '3'.repeat(32);
  try {
    await host.load(new AbortController().signal);
    web.load([''], 0, { key });
    web.run("project().images[0].push({id:'3'.repeat(32),bytes:new Uint8Array([1,2])});persist();project().prompts[0]='label';persist()");
    const [paste, edit] = web.sent;
    assert.equal(paste.uploads.length, 1);
    assert.equal(edit.uploads.length, 0);
    paste.uploads[0].bytes = new Uint8Array(pixel);
    await host.receive({ ...paste, id: key });
    await host.receive({ ...edit, id: key });
    await host.receive({ type: 'flushNotes' });
    assert.deepEqual(store.shared('notes:' + key), { revision: 2, notes: ['label'], images: [[imageId]] });
    const request = { type: 'noteImage', key, id: key, imageId };
    const before = sent.length;
    await host.receive({ ...request, key: 'other' });
    await host.receive({ ...request, id: 'other' });
    assert.equal(sent.length, before);
    await host.receive(request);
    assert.deepEqual(Buffer.from(sent.at(-1).bytes), pixel);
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
