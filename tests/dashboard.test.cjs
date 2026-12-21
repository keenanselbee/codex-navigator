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
  const { readFileHistory } = require('../dist/dashboard-data');
  const hash = state.states[1].head;
  const recent = await readFileHistory(other, hash, '7d');
  assert.equal(recent.history.length, 2);
  assert.equal(recent.history[0][2], 'Change a file');
  assert.deepEqual(recent.history[0][3], ['two words.txt']);
  assert.equal(recent.limited, false);
  assert.deepEqual((await readFileHistory(other, hash, '30')).history, recent.history);
  await assert.rejects(readFileHistory(root, hash, '--all'));
  await assert.rejects(readFileHistory(root, '--all', '7d'));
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
  const detail = [];
  const summary = await diskStats(root, new AbortController().signal, detail);
  assert.equal(detail.length, 4);
  assert.ok(detail.some(([key, size]) => key === 'build/asset.bin' && size === 7));
  assert.ok(!JSON.stringify(summary).includes('asset.bin'));
  assert.ok(detail.every((file, i) => !i || file[1] <= detail[i - 1][1]));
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
      value: '', style: {}, classList: { toggle() {} }, getAttribute(name) { return this[name]; }, setAttribute(name, value) { this[name] = String(value); },
      getBoundingClientRect() { return { top: 0 }; }, insertAdjacentHTML(_, html) { this.innerHTML += html; },
      addEventListener() {}, matches() { return false; }, focus() {}, scrollIntoView() {}, contains() { return false; },
      close() { this.open = false; }, showModal() { this.open = true; }, querySelectorAll() { return []; },
    });
    return nodes.get(id);
  };
  const views = ['recent', 'active', 'tree', 'size'].map(view => Object.assign(node(view), { dataset: { view } }));
  const metrics = ['size', 'count'].map(metric => Object.assign(node('metric-' + metric), { dataset: { metric } }));
  const context = vm.createContext({
    acquireVsCodeApi: () => ({ postMessage: message => sent.push(structuredClone(message)) }),
    document: { getElementById: node, createElement: () => node(Symbol()), querySelector: node,
      querySelectorAll: selector => selector === '[data-view]' ? views : selector === '[data-metric]' ? metrics : [], addEventListener() {} },
    window: { addEventListener() {} }, ResizeObserver: class { observe() {} },
  });
  const run = source => vm.runInContext(source, context);
  for (const file of ['dashboard.js', 'dashboard-images.js', 'dashboard-file-model.js',
    'dashboard-file-views.js', 'dashboard-explore.js', 'dashboard-files.js']) run(fs.readFileSync(path.join(__dirname, '../media', file), 'utf8'));
  run("selected='id'; renderPrompts=flash=()=>{}; const renderPanel=renderFiles; let renders=0; mapSizes=renderFiles=()=>renders++");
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

test('Recent and folder dates compare instants across time zones', () => {
  const { load, run } = dashboardView();
  const newer = '2026-12-21T02:00:00-08:00', older = '2026-12-21T10:00:00+02:00';
  const files = [['dir/z.txt', 2, older, 'old'], ['dir/inner/b.txt', 1, newer, 'new'],
    ['dir/a.txt', 1, '2026-12-21T10:00:00+00:00', 'same'], ['outside.txt', 1, '', '']];
  load([''], 0, { files });
  const collection = run("project().model.select('', '', '')");
  assert.deepEqual(Array.from(collection.recent, row => row[0]), ['dir/a.txt', 'dir/inner/b.txt', 'dir/z.txt', 'outside.txt']);
  assert.equal(Date.parse(collection.tree.folders[0].latest), Date.parse(newer));
  assert.equal(Date.parse(collection.tree.latest), Date.parse(newer));
  assert.equal(collection.files[0][0], 'dir/z.txt');
});

test('file views reuse tracked data across work-folder updates and isolate each repository', () => {
  const { load, run, node, sent } = dashboardView();
  run('renderFiles=renderPanel');
  const files = [['dir/b.txt', 13, '2025-01-01', 'b'], ['dir/a.js', 1, '2026-01-01', 'a']];
  load([''], 0, { files });
  const html = () => node('results').innerHTML;
  assert.equal(node('viewPicker').value, 'recent');
  assert.ok(html().indexOf('a.js') < html().indexOf('b.txt'));
  node('size').onclick();
  assert.equal(node('viewPicker').value, 'size');
  assert.ok(html().indexOf('b.txt') < html().indexOf('a.js'));
  const collection = run("project().model.select('', '', '')");
  const dir = collection.tree.folders[0];
  assert.deepEqual([dir.count, dir.size, dir.latest], [2, 14, '2026-01-01']);
  assert.equal(collection.files[0][0], 'dir/b.txt');
  run("pickFileView('active')");
  assert.equal(node('active')['aria-pressed'], 'true');
  assert.deepEqual(sent, ['size', 'active'].map(view => ({ type: 'fileView', id: 'id', key: 'repo', view })));
  const states = [{ edits: ['new.txt', 'dir/a.js'], committed: ['dir/a.js'] }, { edits: ['dir/a.js'], committed: [] }];
  load([''], 0, { states, fileView: 'size' });
  assert.match(html(), /new.txt/);
  assert.match(html(), /2 folders/);
  assert.equal(run("project().model.select('', '', '').tree"), collection.tree);
  assert.equal(collection.tree.count, 2);
  load([''], 0, { states: [{ edits: [], committed: [] }] });
  assert.match(html(), /No matching files/);
  load([''], 0, { key: 'another', files: [], fileView: 'obsolete' });
  assert.equal(node('viewPicker').value, 'recent');
  assert.notEqual(run("project().model.select('', '', '')"), collection);
  load([''], 0, { files, fileView: 'tree' });
  assert.equal(node('viewPicker').value, 'tree');
  assert.equal(sent.length, 2, 'restoring a view does not trigger a save or Git refresh');
});

test('directory search has one visible row limit and preserves manual expansion when cleared', () => {
  const { load, run, node } = dashboardView();
  run('renderFiles=renderPanel');
  const files = Array.from({ length: 400 }, (_, i) => ['package' + (i % 20) + '/nested/test' + i + '.js', i, '', '']);
  load([''], 0, { files, fileView: 'tree' });
  const count = () => (node('results').innerHTML.match(/class="file"/g) || []).length;
  assert.equal(count(), 20);
  assert.doesNotMatch(node('results').innerHTML, /Show more/);
  run("expanded.add('package0/');renderFiles()");
  assert.equal(count(), 21);
  node('search').value = 'TEST';
  node('search').oninput();
  assert.equal(count(), 160);
  assert.match(node('results').innerHTML, /Show more/);
  run('limit+=200;renderFiles()');
  assert.equal(count(), 360);
  node('search').value = '';
  node('search').oninput();
  assert.equal(count(), 21);
  node('groupBy').value = 'ext';
  run("filterGroup='.js';renderFiles()");
  assert.equal(count(), 21);
  run("filterGroup='.ts';renderFiles()");
  assert.match(node('results').innerHTML, /No matching files/);
});

test('longer histories keep commits 32 positions apart distinct and count folders once per commit', () => {
  const { load, run } = dashboardView();
  const history = Array.from({ length: 40 }, (_, i) => ['id' + i, '', 'entry' + i,
    i === 0 ? ['a/one', 'a/two'] : i === 32 ? ['a/three'] : []]);
  load([''], 0, { history });
  assert.deepEqual([...run("project().model.hits.get('a/')")], [0, 32]);
  assert.doesNotMatch(run("changeList('a/one')"), /entry32/);
  assert.match(run("changeList('a/three')"), /entry32/);
});

test('shared views escape file names, respect filters and step through activity without current edits', () => {
  const { node, run, load, sent } = dashboardView();
  run('renderFiles=renderPanel');
  const history = [['new', '2026-01-02', '<recent>', ['src/one.ts']], ['old', '2026-01-01', 'older', ['src/two.ts']]];
  const files = [['src/one.ts', 7, '2026-01-02', 'new'], ['src/two.ts', 11, '2026-01-01', 'old'], ['danger/"><img>.html', 300, '', '']];
  const states = [{ id: 'a', root: 'main', edits: ['src/one.ts', 'tmp.txt'], committed: [] },
    { id: 'b', edits: [], committed: ['src/one.ts'] }];
  load([''], 1, { files, history, states, root: 'main' });
  const html = () => node('results').innerHTML;
  for (const [id, mark] of Object.entries({ tree: 'dir:src/', flow: 'file:src/one.ts', compact: 'ticks',
    matrix: 'column:1,2', treemap: 'class="tile"', structure: 'boxNode', skyline: 'tower', sunburst: '<path role="button"' })) {
    run("pickFileView('" + id + "')");
    assert.ok(html().includes(mark), id);
    assert.doesNotMatch(html(), /<img>|NaN|Infinity/);
    assert.equal(sent.at(-1).view, id);
  }
  run("focusDirectory('src/')");
  assert.match(html(), /one.ts/);
  assert.doesNotMatch(html(), /danger/);
  node('pathStatus').value = 'overlap';
  node('pathStatus').onchange();
  assert.match(html(), /Overlap/);
  assert.doesNotMatch(html(), /two.ts/);
  run("showFile('src/one.ts')");
  assert.match(node('dcontent').innerHTML, /Compare with HEAD/);
  run('dismiss(); moveCursor(1)');
  assert.doesNotMatch(html(), /Overlap|Local edit|new \//);
  assert.match(html(), /two.ts/);
  assert.equal(node('pathStatus').disabled, true);
  run("showFile('src/one.ts')");
  assert.doesNotMatch(node('dcontent').innerHTML, /Compare with HEAD|recent/);
  run('dismiss(); moveCursor(-1)');
  assert.match(html(), /Overlap/);
  assert.equal(node('pathStatus').disabled, false);
  node('pathStatus').value = 'all';
  node('search').value = 'two.ts';
  node('search').oninput();
  assert.equal(run("activityFor('src/').last"), 1);
  assert.equal(run("activityFor('src/').pending"), 0);
});

test('disk charts retain full counts without mixing Git history, pending changes, or cached paths', () => {
  const { node, run, load, sent } = dashboardView();
  run('renderFiles=renderPanel');
  const files = [['src/a.ts', 3, '', '']];
  const disk = { at: Date.now() - 8 * 86400000, skipped: 2, groups: [
    ['src', '.ts', 1, 7], ['build', '.bin', 20000, 75000], ['', '', 1, 3, 'Docs'], ['', '.txt', 1, 0],
  ] };
  load([''], 0, { files, disk, states: [{ edits: ['pending'], committed: [] }] });
  assert.equal(run("galleryContent().match(/data-choice=/g).length"), 11);
  assert.match(node('scan').title, /8 days ago.*2 skipped/);
  assert.match(node('scan').style.color, /rose/);
  run("selectSource('disk')");
  assert.equal(run('filesView'), 'treemap');
  assert.match(node('diskNotice').innerHTML, /Saved totals/);
  assert.equal(run("galleryContent().match(/data-choice=/g).length"), 6);
  assert.doesNotMatch(run('galleryContent()'), /Pending|Matrix|Flow/);
  run("receiveDisk(data.disk,[['src/a.ts',7],['build/<img>.bin',70000],['README',3],['a.txt',0]])");
  const all = run("project().diskModel.select('', 'folder', '').tree");
  assert.deepEqual([all.count, all.size], [20003, 75010]);
  const other = run("project().diskModel.select('', 'ext', '.bin').tree");
  assert.deepEqual([other.count, other.size], [20000, 75000]);
  assert.deepEqual([...other.directories.keys()], ['build/'], 'group labels must not create extra folders');
  assert.equal(other.folders[0].files.length, 2, 'one named path and one aggregate');
  assert.equal(run("project().diskModel.select('', 'type', 'Docs').tree.count"), 2, 'README and the empty text file');
  for (const view of ['tree', 'size', 'structure', 'treemap', 'skyline', 'sunburst']) {
    run("pickFileView('" + view + "')");
    assert.equal(node('viewPicker').value, view);
    assert.equal(node('timeToggle').hidden, true);
    assert.equal(node('pathStatus').hidden, true);
    assert.doesNotMatch(node('results').innerHTML, /pending|Local edit|<img>|Infinity|NaN/);
  }
  run("pickFileView('size'); pickFileView('active')");
  assert.equal(run('filesView'), 'size');
  assert.match(node('results').innerHTML, /&lt;img&gt;/);
  assert.doesNotMatch(node('results').innerHTML, /19,999/);
  run("showFile('src/a.ts')");
  assert.match(node('dcontent').innerHTML, /7 B on disk/);
  assert.doesNotMatch(node('dcontent').innerHTML, /inspect:|diff:|Copy.*TODO/);
  run("dismiss(); selectSource('tracked')");
  assert.equal(run('filesView'), 'recent');
  assert.match(node('results').innerHTML, /3 B/);
  assert.equal(sent.length, 0);
  run("pickFileView('skyline'); selectSource('disk'); selectSource('tracked')");
  assert.equal(run('filesView'), 'skyline');
  node('activityWeight').onclick();
  assert.equal(run('chartWeight()'), 'hits');
  node('metric-count').onclick();
  assert.equal(run('chartWeight()'), 'count');
  run("selectSource('disk')");
  load([''], 0, { key: 'different', files });
  assert.equal(run('onDisk()'), false);
  assert.equal(run('project().diskModel'), undefined);
});

test('chart budgets keep small items accessible and empty weights have a list fallback', () => {
  const { node, run, load } = dashboardView();
  run('renderFiles=renderPanel');
  const files = Array.from({ length: 10000 }, (_, i) => [String(i) + '.ts', 0]);
  load([''], 1, { files, fileView: 'treemap' });
  node('metric-count').onclick();
  assert.ok(node('results').innerHTML.match(/class="tile"/g).length <= 96);
  assert.equal(run('chartGroups[0].length'), files.length - 95);
  run('groupList(0,0)');
  assert.match(node('dcontent').innerHTML, /Next/);
  run('dismiss()');
  node('metric-size').onclick();
  assert.match(node('results').innerHTML, /View in Folders/);
  assert.doesNotMatch(node('results').innerHTML, /NaN|Infinity/);
});

test('range and folder responses must still belong to the current request and HEAD', () => {
  const { node, run, load, sent } = dashboardView();
  run('renderFiles=renderPanel');
  load([''], 1, { files: [['a', 1]] });
  for (const range of ['30', '7d']) {
    node('fileRange').value = range;
    node('fileRange').onchange();
  }
  const respond = message => run('explorerResult(' + JSON.stringify(message) + ')');
  const history = [['first', '2026-01-01', 'first', ['a']]];
  respond({ ...sent.at(-2), history });
  respond({ ...sent.at(-1), head: 'other', history });
  assert.equal(run('fileHistory().length'), 0);
  respond({ ...sent.at(-1), history, limited: true });
  assert.equal(run('positionHits("a")[0]'), 0);
  assert.match(node('timeCaption').textContent, /limit reached/);
  run("browseDisk('x/');browseDisk('y/')");
  const disk = { entries: [['x/old', 10, 1, false]], count: 1, bytes: 10, skipped: 0 };
  respond({ ...sent.at(-2), ...disk });
  assert.doesNotMatch(node('dcontent').innerHTML, />old</);
  respond({ ...sent.at(-1), ...disk, entries: [['y/<script>', 10, 1, false]] });
  assert.match(node('dcontent').innerHTML, /&lt;script&gt;/);
  load([''], 1, { key: 'different', files: [] });
  assert.equal(run('fileHistory().length'), 0);
  assert.equal(node('fileRange').value, '12');
});

test('folder inspection rejects escapes and links, skips Git internals and bounds its response', async t => {
  const { checkedDashboardPath, readDiskFolder } = require('../dist/dashboard-data');
  const base = fixture(t), root = path.join(base, 'checkout'), outside = path.join(base, 'outside');
  fs.mkdirSync(path.join(root, '.git'), { recursive: true });
  fs.mkdirSync(path.join(root, 'build'));
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, 'secret'), 'outside');
  fs.writeFileSync(path.join(root, '.git', 'config'), 'config');
  fs.writeFileSync(path.join(root, 'build', 'thing'), 'hello');
  fs.symlinkSync(outside, path.join(root, 'jump'), process.platform === 'win32' ? 'junction' : 'dir');
  const control = new AbortController();
  for (const key of ['../', 'build/../', 'jump/', '.GiT/', '/build/', 'bad\\path/', 'C:/', 'build//']) {
    await assert.rejects(readDiskFolder(root, key, control.signal));
  }
  await assert.rejects(checkedDashboardPath(root, 'jump/secret', false));
  assert.equal(await checkedDashboardPath(root, 'build/thing', false), fs.realpathSync.native(path.join(root, 'build', 'thing')));
  const info = await readDiskFolder(root, '', control.signal);
  assert.deepEqual(info.entries, [['build/', 5, 1, true]]);
  assert.equal(info.limited, false);
  for (let i = 0; i < 302; i++) fs.writeFileSync(path.join(root, 'build', String(i)), '');
  const sub = await readDiskFolder(root, 'build/', control.signal);
  assert.equal(sub.entries.length, 300);
  assert.equal(sub.omitted, 3);
  assert.equal(sub.entries[0][0], 'build/thing');
  control.abort();
  await assert.rejects(readDiskFolder(root, '', control.signal), { name: 'AbortError' });
});

function dashboardHost(root, profiles, api = {}, repositoryKey = folderKey) {
  const vm = require('node:vm'), exports = {}, sent = [];
  const data = require('../dist/dashboard-data');
  vm.runInNewContext(fs.readFileSync(require.resolve('../dist/dashboard'), 'utf8'), {
    exports, AbortController, setTimeout, clearTimeout, clearInterval,
    require: name => name === 'vscode' ? { env: {}, ...api, workspace: { isTrusted: true, getConfiguration: () => ({ get: () => false }) } }
      : name === './dashboard-data' ? { ...data, workFolders: async root => {
          const folder = { root, head: 'abc', edits: [], committed: [] };
          return { key: repositoryKey(root), selected: folder, states: [folder] };
        },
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

test('file actions verify the checkout and the selected source before opening or comparing', async t => {
  const dir = fixture(t), root = path.join(dir, 'test');
  fs.mkdirSync(root);
  const env = { ...process.env, GIT_CONFIG_GLOBAL: path.join(dir, 'empty'), GIT_CONFIG_NOSYSTEM: '1' };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE']) delete env[key];
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid',
    '-c', 'core.hooksPath=' + path.join(dir, 'empty-hooks'), ...args], { cwd: root, env, windowsHide: true, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  fs.writeFileSync(path.join(root, '.gitignore'), 'private.txt\n');
  fs.writeFileSync(path.join(root, 'tracked.txt'), 'start');
  git('add', '.');
  git('commit', '-qm', 'start');
  fs.writeFileSync(path.join(root, 'tracked.txt'), 'modified');
  fs.writeFileSync(path.join(root, 'private.txt'), 'ignored');
  const opened = [], compared = [], warnings = [];
  const { host, sent } = dashboardHost(root, { shared: () => ({ notes: [''], revision: 0 }) }, {
    Uri: { file: value => value }, commands: { executeCommand: (...args) => compared.push(args) },
    extensions: { getExtension: () => ({ exports: { getAPI: () => ({ toGitUri: (uri, head) => [uri, head] }) } }) },
    window: { showTextDocument: uri => opened.push(uri), showWarningMessage: m => warnings.push(m) },
  });
  await host.load(new AbortController().signal);
  const folders = await workFolders(root);
  const { key, selected: { head } } = folders;
  host.panel = { visible: true, dispose() {} };
  t.after(() => host.dispose());
  host.current = folders;
  host.overview = { key, head, data: await readOverview(root, head) };
  const request = (type, extra) => host.receive({ type, key, id: folderKey(root), head, request: 1, ...extra });
  await request('inspect', { path: 'private.txt' });
  await request('inspect', { path: 'tracked.txt', head: 'old' });
  await request('inspect', { path: 'tracked.txt', key: 'other' });
  assert.equal(opened.length, 0);
  await request('inspect', { path: 'tracked.txt' });
  await request('inspect', { path: 'tracked.txt', diff: true });
  assert.deepEqual(opened, [fs.realpathSync.native(path.join(root, 'tracked.txt'))]);
  assert.deepEqual(compared[0].slice(0, 3), ['vscode.diff', [opened[0], head], opened[0]]);
  await request('history', { range: '30' });
  assert.equal(sent.at(-1).history.length, 1);
  await request('diskFolder', { folder: '' });
  assert.equal(sent.at(-1).count, 3);
  folders.states[0].checkout = 'changed';
  await request('inspect', { path: 'tracked.txt' });
  assert.equal(opened.length, 1);
  assert.equal(warnings.length, 1);
});

test('a requested scan sends paths only to the selected panel and saves aggregates only', async t => {
  const root = fixture(t), id = folderKey(root), state = new Map();
  const { host, sent } = dashboardHost(root, { shared: () => ({ notes: [''], revision: 0 }) });
  t.after(() => host.dispose());
  host.context.workspaceState = { get: k => state.get(k), update: (k, v) => state.set(k, v) };
  fs.writeFileSync(path.join(root, 'sample.dat'), 'test');
  await host.load(new AbortController().signal);
  await host.receive({ type: 'scan', id: 'unselected' });
  assert.equal(state.size, 0);
  await host.receive({ type: 'scan', id });
  const live = sent.find(m => m.type === 'disk');
  assert.ok(live.files.some(([key, size]) => key === 'sample.dat' && size === 4));
  assert.equal(sent.at(-1).type, 'scanEnd');
  assert.equal(state.get('dashboard.disk.v2.' + id), live.stats);
  assert.doesNotMatch(JSON.stringify([...state]), /sample.dat/);
});

test('a cancelled scan awaiting storage does not leave the next repository busy', async t => {
  const first = fixture(t), second = fixture(t), id = folderKey(first);
  const { host, sent } = dashboardHost(first, { shared: () => ({ notes: [''], revision: 0 }) });
  t.after(() => host.dispose());
  host.repositories = () => [first, second].map(fsPath => ({ rootUri: { scheme: 'file', fsPath } }));
  const saving = Promise.withResolvers(), resume = Promise.withResolvers();
  host.context.workspaceState = { get: () => undefined, update: key => {
    if (key === 'dashboard.disk.v2.' + id) { saving.resolve(); return resume.promise; }
  } };
  await host.load(new AbortController().signal);
  const scan = host.receive({ type: 'scan', id });
  try {
    await Promise.race([saving.promise, scan.then(() => assert.fail('scan did not save totals'))]);
    await host.receive({ type: 'select', id: folderKey(second) });
    await host.load(new AbortController().signal);
    const next = sent.findLast(message => message.type === 'data');
    assert.equal(next.root, second);
    assert.equal(next.scanning, false);
  } finally {
    resume.resolve();
    await scan;
  }
  assert.ok(!sent.some(message => message.type === 'disk'));
});

test('a linked checkout scan cannot finish in the original folder under the same tab ID', async t => {
  const main = fixture(t), linked = fixture(t), id = folderKey(main);
  const { host, sent } = dashboardHost(main, { shared: () => ({ notes: [''], revision: 0 }) }, {}, () => id);
  t.after(() => host.dispose());
  const worktrees = [{ path: main, main: true }, { path: linked }];
  const repo = fsPath => ({ rootUri: { scheme: 'file', fsPath }, state: { worktrees } });
  const open = [repo(linked)];
  host.repositories = () => open;
  const saving = Promise.withResolvers(), resume = Promise.withResolvers();
  host.context.workspaceState = { get: () => undefined, update: key => {
    if (key === 'dashboard.disk.v2.' + folderKey(linked)) { saving.resolve(); return resume.promise; }
  } };
  fs.writeFileSync(path.join(linked, 'linked.txt'), 'old');
  fs.writeFileSync(path.join(main, 'main.txt'), 'new');
  await host.load(new AbortController().signal);
  const scan = host.receive({ type: 'scan', id });
  try {
    await Promise.race([saving.promise, scan.then(() => assert.fail('linked scan did not save totals'))]);
    open.push(repo(main));
    await host.load(new AbortController().signal);
  } finally {
    resume.resolve();
    await scan;
  }
  const next = sent.findLast(m => m.type === 'data');
  assert.equal(next.id, id);
  assert.equal(next.root, main);
  assert.ok(!sent.some(m => m.type === 'disk'), 'linked paths reached the main checkout');
  assert.equal(next.scanning, false);
  await host.receive({ type: 'scan', id });
  assert.deepEqual(Array.from(sent.findLast(m => m.type === 'disk').files, row => row[0]), ['main.txt']);
});

test('only a valid file view for the selected repository can change its workspace setting', async t => {
  const root = fixture(t), key = folderKey(root), state = new Map();
  const { host, sent } = dashboardHost(root, { shared: () => ({ notes: [''], revision: 0 }) });
  t.after(() => host.dispose());
  host.context.workspaceState = { get: k => state.get(k), update: (k, v) => v ? state.set(k, v) : state.delete(k) };
  const load = () => host.load(new AbortController().signal);
  await load();
  const select = (view, extra = {}) => host.receive({ type: 'fileView', id: key, key, view, ...extra });
  await select('bogus');
  await select('tree', { key: 'other' });
  await select('tree', { id: 'other' });
  assert.equal(state.size, 0);
  await select('tree');
  assert.equal(state.get('dashboard.fileView.' + key), 'tree');
  assert.equal(sent.filter(message => message.type === 'data').length, 1);
  await load();
  assert.equal(sent.filter(message => message.type === 'data').at(-1).fileView, 'tree');
  await select('recent');
  assert.equal(state.size, 0);
});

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
