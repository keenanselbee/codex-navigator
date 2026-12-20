'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFile, execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs'), path = require('node:path');
const { promisify } = require('node:util');
const { createTestRun } = require('../tools/test-run.cjs');
const { prepareAgentHelper, prepareReservationHelper, prepareLabelHelper, installAgentHelper,
  reservationHelperStatus } = require('../dist/agent-helper');
const { clearReservation, reservations, reviewReservations } = require('../dist/work-reservation');
const { repositoryIdentity, folderKey } = require('../dist/dashboard-data');

function fixture(t) {
  const run = createTestRun(path.resolve(__dirname, '../.codex-temp'), 'work-reservation-');
  t.after(() => { run.clean([]); fs.rmdirSync(run.directory); });
  const home = run.directory, repo = path.join(home, 'main repo'), other = path.join(home, 'second');
  const file = path.join(home, 'AGENTS.md');
  const helper = path.join(home, 'codex-navigator', 'work-reservation.js');
  fs.mkdirSync(repo);
  const env = { ...process.env, GIT_CONFIG_GLOBAL: path.join(home, 'empty'), GIT_CONFIG_NOSYSTEM: '1' };
  for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE']) delete env[k];
  const git = (root, ...args) => execFileSync('git', ['-c', 'user.name=Example', '-c', 'user.email=test@example.invalid',
    '-c', 'core.hooksPath=' + path.join(home, 'empty-hooks'), ...args],
    { cwd: root, env, windowsHide: true, stdio: 'pipe', encoding: 'utf8' });
  git(repo, 'init', '-qb', 'main');
  fs.writeFileSync(path.join(repo, 'work.txt'), 'committed');
  git(repo, 'add', '.');
  git(repo, 'commit', '-qm', 'Snapshot');
  git(repo, 'worktree', 'add', '-qb', 'navigator/test', other);
  const ids = [randomUUID(), randomUUID()];
  fs.mkdirSync(path.join(home, 'sessions'));
  for (const id of ids) fs.writeFileSync(path.join(home, 'sessions', 'rollout-' + id + '.jsonl'),
    JSON.stringify({ type: 'session_meta', payload: { id, cwd: repo, source: 'vscode' } }) + '\n');
  const invoke = (id, ...args) => require(helper).coordinate(args, home, id, args[1]);
  return { home, repo, other, file, helper, ids, git, invoke };
}

test('reservation setup upgrades, repairs, and removes only its own global guidance', async t => {
  const { home, file, helper, ids, invoke, repo } = fixture(t);
  fs.writeFileSync(file, 'My rules\r\n');
  installAgentHelper(prepareLabelHelper(home));
  installAgentHelper(prepareAgentHelper(home));
  const original = fs.readFileSync(file, 'utf8');
  assert.equal(reservationHelperStatus(home).present, false);
  installAgentHelper(prepareReservationHelper(home));
  const ready = fs.readFileSync(file, 'utf8');
  assert.equal(reservationHelperStatus(home).installed, true);
  assert.equal(installAgentHelper(prepareReservationHelper(home)).changed, false);
  assert.match(ready, /work-reservation\.js/);
  fs.appendFileSync(helper, '// stale');
  assert.equal(reservationHelperStatus(home).installed, false);
  installAgentHelper(prepareReservationHelper(home));
  assert.equal(reservationHelperStatus(home).installed, true);
  for (const text of [ready.repeat(2), ready.replace('reservations:end', 'labels:end'), ready.replace(' reserve ', ' edit ')]) {
    fs.writeFileSync(file, text);
    assert.throws(() => prepareReservationHelper(home, false), /Ambiguous/);
    assert.throws(() => prepareLabelHelper(home), /Ambiguous/);
    assert.equal(fs.readFileSync(file, 'utf8'), text);
  }
  fs.writeFileSync(file, ready.replace('Keep the returned token', 'Save the returned token'));
  assert.equal(reservationHelperStatus(home).installed, false);
  installAgentHelper(prepareReservationHelper(home));
  const held = await invoke(ids[0], 'reserve', repo);
  installAgentHelper(prepareReservationHelper(home, false));
  assert.equal(fs.readFileSync(file, 'utf8'), original);
  await assert.rejects(invoke(ids[1], 'reserve', repo), /setup/);
  assert.equal((await invoke(ids[0], 'release', repo, held.token)).status, 'released');
});

test('two independent helpers contend for one checkout, then use distinct worktrees without touching pending work', async t => {
  const { home, repo, other, ids, git, helper, invoke } = fixture(t);
  installAgentHelper(prepareReservationHelper(home));
  fs.writeFileSync(path.join(repo, 'work.txt'), 'staged');
  git(repo, 'add', 'work.txt');
  fs.writeFileSync(path.join(repo, 'work.txt'), 'unsaved by Git');
  fs.writeFileSync(path.join(repo, 'other.txt'), 'local');
  const before = () => [git(repo, 'status', '--porcelain'), git(repo, 'rev-parse', 'HEAD'),
    git(repo, 'show', ':work.txt'), fs.readFileSync(path.join(repo, 'work.txt'), 'utf8'),
    fs.readFileSync(path.join(repo, 'other.txt'), 'utf8')];
  const original = before();
  const program = 'require(process.argv[1]).coordinate(["reserve", process.argv[2]], process.argv[3], process.argv[4])'
    + '.then(x => console.log(JSON.stringify(x)), e => { console.error(e.message); process.exitCode=1; })';
  const attempts = await Promise.allSettled(ids.map(id => promisify(execFile)(process.execPath,
    ['-e', program, helper, repo, home, id], { cwd: repo, windowsHide: true, timeout: 15000 })));
  const winner = attempts.findIndex(r => r.status === 'fulfilled');
  assert.equal(attempts.filter(r => r.status === 'fulfilled').length, 1);
  const owner = ids[winner], second = ids[1 - winner], token = JSON.parse(attempts[winner].value.stdout).token;
  assert.match(attempts[1 - winner].reason.stderr, /Another chat reserved/);
  const key = await repositoryIdentity(repo);
  const rows = reservations(home, key, [{ id: 'local/' + owner, title: 'First job' }]);
  assert.equal(rows.size, 1);
  const row = rows.get(folderKey(fs.realpathSync(repo)));
  assert.equal(row.title, 'First job');
  assert.notEqual(row.generation, token);
  await assert.rejects(invoke(second, 'release', repo, token), /changed/);
  await assert.rejects(invoke(owner, 'reserve', other), /original reservation/);
  await assert.rejects(invoke(owner, 'check', other, token), /original reservation/);
  assert.equal((await invoke(owner, 'check', repo, token)).status, 'verified');
  const linked = await invoke(second, 'reserve', other);
  assert.equal(reservations(home, key).size, 2);
  assert.equal((await invoke(second, 'check', other, linked.token)).status, 'verified');
  fs.writeFileSync(path.join(other, 'work.txt'), 'second task');
  git(other, 'commit', '-qam', 'Only linked work');
  assert.deepEqual(before(), original);
  assert.equal(await clearReservation(home, key, repo, row.generation), true);
  const next = await invoke(owner, 'reserve', repo);
  assert.equal(await clearReservation(home, key, repo, row.generation), false);
  await assert.rejects(invoke(owner, 'release', repo, token), /changed/);
  await assert.rejects(invoke(owner, 'check', repo, token), /original reservation/);
  assert.equal((await invoke(owner, 'release', repo, next.token)).status, 'released');
  assert.equal((await invoke(second, 'release', other, linked.token)).status, 'released');
  assert.equal(reservations(home, key).size, 0);
  assert.deepEqual(before(), original);
});

test('a moved checkout stays reserved and requires review at its new path', async t => {
  const { home, repo, other, ids, git, invoke } = fixture(t);
  const { workFolders } = require('../dist/dashboard-data');
  installAgentHelper(prepareReservationHelper(home));
  const held = await invoke(ids[0], 'reserve', other);
  const moved = path.join(home, 'moved work');
  git(repo, 'worktree', 'move', other, moved);
  await assert.rejects(invoke(ids[1], 'reserve', moved), /Another chat reserved/);
  await assert.rejects(invoke(ids[0], 'check', moved, held.token), /original reservation/);
  await assert.rejects(invoke(ids[0], 'release', moved, held.token), /changed/);
  const state = await workFolders(repo);
  const rows = reservations(home, state.key, [{ id: ids[0], title: 'Original' }], state.states);
  assert.equal(rows.size, 1);
  const claim = rows.get(folderKey(moved));
  assert.equal(claim.moved, true);
  assert.equal(claim.title, 'Original');
  git(repo, 'worktree', 'add', '-qb', 'navigator/reused', other);
  await assert.rejects(invoke(ids[0], 'check', other, held.token), /original reservation/);
  await assert.rejects(invoke(ids[0], 'release', other, held.token), /changed/);
  assert.equal(await clearReservation(home, state.key, other, claim.generation), false);
  assert.equal(await clearReservation(home, state.key, moved, claim.generation), true);
  const replacement = await invoke(ids[1], 'reserve', moved);
  assert.equal(await clearReservation(home, state.key, moved, claim.generation), false);
  assert.equal((await invoke(ids[1], 'check', moved, replacement.token)).status, 'verified');
});

test('identity checks find a moved reservation beyond the twelve status inspections', async t => {
  const { home, repo, other, ids, git, invoke } = fixture(t);
  const { workFolders } = require('../dist/dashboard-data');
  installAgentHelper(prepareReservationHelper(home));
  const held = await invoke(ids[0], 'reserve', other);
  const key = await repositoryIdentity(repo), original = folderKey(other);
  const generation = reservations(home, key).get(original).generation;
  for (let i = 0; i < 11; i++) git(repo, 'worktree', 'add', '--detach', '-q', path.join(home, 'extra-' + i));
  const moved = path.join(home, 'zz-moved');
  git(repo, 'worktree', 'move', other, moved);
  const state = await workFolders(repo);
  assert.equal(state.states.length, 12);
  assert.ok(!state.states.some(folder => folder.root === moved));
  const reviewed = await reviewReservations(home, state, []);
  assert.equal(reviewed.get(folderKey(moved)).generation, generation);
  assert.ok([...reviewed.keys()].every(id => state.registered.has(id)));
  assert.equal(await clearReservation(home, key, repo, generation, original), false, 'a missing-path request cannot clear it');
  await assert.rejects(invoke(ids[1], 'reserve', moved), /Another chat reserved/);
  git(repo, 'worktree', 'move', moved, other);
  assert.equal((await invoke(ids[0], 'check', other, held.token)).status, 'verified');
});

test('a reused path needs separate confirmation and the replacement must stay the same', async t => {
  const { home, repo, other, ids, git, invoke } = fixture(t);
  const { workFolders } = require('../dist/dashboard-data');
  installAgentHelper(prepareReservationHelper(home));
  await invoke(ids[0], 'reserve', other);
  const key = await repositoryIdentity(repo), id = folderKey(repo), original = folderKey(other);
  const generation = reservations(home, key).get(original).generation;
  const replacement = path.join(home, 'replacement'), next = path.join(home, 'next');
  git(repo, 'worktree', 'add', '-q', '--detach', replacement);
  git(repo, 'worktree', 'remove', other);
  git(repo, 'worktree', 'move', replacement, other);
  const state = await workFolders(repo);
  const review = await reviewReservations(home, state, []);
  const [reviewId, previous] = [...review][0];
  assert.equal(previous.replaced.root, other);
  assert.equal(previous.generation, generation);
  assert.equal(await clearReservation(home, key, repo, generation, original), false);
  let confirm, prompts = 0, data;
  const Dashboard = dashboardClass({
    workspace: { isTrusted: true, getConfiguration: () => ({ get: () => false }) }, env: {},
    window: { showWarningMessage: async (title, options) => {
      if (!options?.modal) return;
      prompts++;
      assert.match(options.detail, /different checkout/);
      assert.ok(options.detail.includes(other));
      return confirm?.();
    } },
  });
  const settings = { get: (_, fallback) => fallback };
  const host = new Dashboard({ workspaceState: settings, globalState: settings }, home,
    { shared: (_, fallback) => fallback }, () => [{ rootUri: { scheme: 'file', fsPath: repo } }],
    () => 'Test', () => [], () => {});
  host.panel = {};
  host.send = msg => { if (msg.type === 'data') data = msg; };
  const refresh = () => host.load(new AbortController().signal);
  host.refresh = () => {};
  await refresh();
  assert.equal(data.missingReservations[0].id, reviewId);
  const request = { type: 'clearReservation', id, folder: reviewId, generation };
  await host.receive(request);
  assert.equal(reservations(home, key).size, 1, 'cancellation keeps the original reservation');
  confirm = () => {
    git(repo, 'worktree', 'move', other, replacement);
    git(repo, 'worktree', 'add', '-q', '--detach', next);
    git(repo, 'worktree', 'move', next, other);
    return 'Clear reservation';
  };
  await host.receive(request);
  assert.equal(reservations(home, key).size, 1, 'another occupant invalidates consent');
  await refresh();
  confirm = () => 'Clear reservation';
  await host.receive(request);
  assert.equal(prompts, 3);
  assert.equal(reservations(home, key).size, 0);
  assert.equal((await invoke(ids[1], 'reserve', other)).status, 'reserved');
  assert.equal((await invoke(ids[0], 'reserve', repo)).status, 'reserved');
});

test('path-only reservations survive upgrade until released or reviewed', async t => {
  const { home, repo, other, ids, invoke } = fixture(t);
  const { DatabaseSync } = require('node:sqlite');
  const digest = text => require('node:crypto').createHash('sha256').update(text).digest('hex');
  installAgentHelper(prepareReservationHelper(home));
  const key = await repositoryIdentity(repo), token = randomUUID();
  const database = path.join(home, 'codex-navigator', 'work-reservations.sqlite');
  const old = new DatabaseSync(database);
  try {
    old.exec('CREATE TABLE reservations (repo TEXT, folder TEXT, owner TEXT, generation TEXT, started INTEGER, PRIMARY KEY(repo,folder), UNIQUE(repo,owner))');
    old.prepare('INSERT INTO reservations VALUES (?,?,?,?,?)').run(key, folderKey(repo), digest(ids[0]), digest(token), Date.now());
  } finally { old.close(); }
  assert.equal(reservations(home, key).get(folderKey(repo)).generation, digest(token));
  await assert.rejects(invoke(ids[1], 'reserve', other), /older reservation/);
  await assert.rejects(invoke(ids[0], 'check', repo, token), /original reservation/);
  assert.equal((await invoke(ids[0], 'release', repo, token)).status, 'released');
  const next = await invoke(ids[1], 'reserve', other);
  assert.equal((await invoke(ids[1], 'check', other, next.token)).status, 'verified');
});

test('fail closed for an unknown identity, a subdirectory, a corrupt database, or a stale plan', async t => {
  const { home, repo, other, ids, file, helper, invoke } = fixture(t);
  const initial = prepareReservationHelper(home);
  fs.writeFileSync(file, 'Changed after preview');
  assert.throws(() => installAgentHelper(initial), /changed/);
  installAgentHelper(prepareReservationHelper(home));
  await assert.rejects(invoke(randomUUID(), 'reserve', repo), /verified local/);
  await assert.rejects(require(helper).coordinate(['reserve', other], home, ids[0], repo), /current directory differs/);
  fs.mkdirSync(path.join(repo, 'nested'));
  await assert.rejects(invoke(ids[0], 'reserve', path.join(repo, 'nested')), /exact Git root/);
  const db = path.join(home, 'codex-navigator', 'work-reservations.sqlite');
  assert.equal(fs.existsSync(db), false);
  fs.writeFileSync(db, 'damaged');
  await assert.rejects(invoke(ids[0], 'reserve', repo));
  assert.equal(fs.readFileSync(db, 'utf8'), 'damaged');
});

function dashboardClass(api) {
  const extension = {};
  require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../dist/dashboard'), 'utf8'), {
    exports: extension, require: name => name === 'vscode' ? api : name === './chat-sidebar' ? {}
      : name.startsWith('./') ? require('../dist/' + name.slice(2)) : require(name),
  });
  return extension.Dashboard;
}

test('dashboard requires current consent and prepares a verified clean branch for a new chat', async t => {
  const { home, repo, ids, git, invoke } = fixture(t);
  installAgentHelper(prepareReservationHelper(home));
  const { workFolders } = require('../dist/dashboard-data');
  const state = await workFolders(repo);
  const id = folderKey(repo);
  const lease = await invoke(ids[0], 'reserve', repo);
  const generation = reservations(home, state.key).get(id).generation;
  fs.writeFileSync(path.join(repo, 'work.txt'), 'pending');
  let choose, created, handoff, confirmed = false;
  const api = { workspace: { isTrusted: true }, env: {}, window: {
    showInformationMessage: async (text, options, ...buttons) => {
      assert.match(text, /last commit/);
      assert.deepEqual(buttons, ['Create folder']);
      assert.match(options.detail, /navigator\/task-/);
      return choose?.();
    },
    showWarningMessage: async () => confirmed ? 'Clear reservation' : undefined,
  } };
  const Dashboard = dashboardClass(api);
  const gitRepo = { rootUri: { scheme: 'file', fsPath: repo }, createWorktree: async options => {
    assert.equal(options.noTrack, true);
    assert.equal(options.commitish, state.selected.head);
    assert.equal(path.dirname(options.path), home);
    git(repo, 'worktree', 'add', '-qb', options.branch, options.path, options.commitish);
    return created = options.path;
  } };
  const host = new Dashboard({}, home, {}, () => [gitRepo], () => 'Repo', () => [], () => {});
  Object.assign(host, { panel: {}, selected: id, current: state, groups: [{ id, root: repo }],
    refresh: () => {}, guide: async (folder, branch) => { handoff = { folder, branch }; } });
  const request = { type: 'prepare', id, head: state.selected.head, generation };
  await host.receive(request);
  assert.equal(created, undefined, 'cancel leaves both Git and chat alone');
  choose = async () => {
    await invoke(ids[0], 'release', repo, lease.token);
    await invoke(ids[1], 'reserve', repo);
    return 'Create folder';
  };
  await host.receive(request);
  assert.equal(created, undefined, 'old confirmation cannot act on a replacement');
  const fresh = reservations(home, state.key).get(id).generation;
  choose = () => 'Create folder';
  await host.receive({ ...request, generation: fresh });
  assert.equal(handoff.folder, created);
  assert.equal(handoff.branch, git(created, 'branch', '--show-current').trim());
  assert.equal(fs.readFileSync(path.join(created, 'work.txt'), 'utf8'), 'committed');
  assert.equal(fs.readFileSync(path.join(repo, 'work.txt'), 'utf8'), 'pending');
  const review = { type: 'clearReservation', id, folder: id, generation: fresh };
  await host.receive(review);
  assert.equal(reservations(home, state.key).size, 1);
  confirmed = true;
  await host.receive(review);
  assert.equal(reservations(home, state.key).size, 0);
});

test('a removed worktree can be reviewed from the same repository without clearing a restored or replacement reservation', async t => {
  const { home, repo, other, ids, git, invoke } = fixture(t);
  installAgentHelper(prepareReservationHelper(home));
  const id = folderKey(repo), folder = folderKey(other), key = await repositoryIdentity(repo);
  const held = await invoke(ids[0], 'reserve', other);
  const active = await invoke(ids[1], 'reserve', repo);
  const original = reservations(home, key).get(id);
  let confirm, prompts = 0, data;
  const Dashboard = dashboardClass({
    workspace: { isTrusted: true, getConfiguration: () => ({ get: () => false }) }, env: {},
    window: { showWarningMessage: async (title, options) => {
      if (!options?.modal) return;
      prompts++;
      assert.match(options.detail, /Repair task/);
      assert.match(options.detail, /missing|no longer listed/i);
      return confirm?.();
    } },
  });
  const settings = { get: (_, fallback) => fallback };
  const host = new Dashboard({ workspaceState: settings, globalState: settings }, home,
    { shared: (_, fallback) => fallback }, () => [{ rootUri: { scheme: 'file', fsPath: repo } }],
    () => 'Test', () => [{ id: ids[0], title: 'Repair task' }], () => {});
  host.panel = {};
  host.send = msg => { if (msg.type === 'data') data = msg; };
  const refresh = () => host.load(new AbortController().signal);
  await refresh();
  assert.equal(data.missingReservations.length, 0);
  const request = { type: 'clearReservation', id, folder, generation: reservations(home, key).get(folder).generation };
  host.current.states = host.current.states.filter(f => f.root !== other);
  await host.receive(request);
  assert.equal(prompts, 0, 'a listed folder outside the inspection limit is protected');
  git(repo, 'worktree', 'remove', other);
  await assert.rejects(invoke(ids[0], 'reserve', repo), /original reservation/);
  await refresh();
  assert.equal(data.missingReservations.length, 1);
  assert.equal(data.missingReservations[0].id, folder);
  assert.equal(data.missingReservations[0].title, 'Repair task');
  assert.ok(!JSON.stringify(data).includes(held.token));
  await host.receive(request);
  assert.equal(prompts, 1);
  assert.equal(reservations(home, key).size, 2, 'cancel keeps both reservations');
  confirm = () => {
    git(repo, 'worktree', 'add', other, 'navigator/test');
    return 'Clear reservation';
  };
  await host.receive(request);
  assert.equal(reservations(home, key).get(folder).generation, request.generation, 'restored during review');
  await invoke(ids[0], 'release', other, held.token);
  await invoke(ids[0], 'reserve', other);
  git(repo, 'worktree', 'remove', other);
  await refresh();
  confirm = () => 'Clear reservation';
  await host.receive(request);
  assert.equal(prompts, 2, 'stale review cannot target a new reservation');
  assert.equal(reservations(home, key).size, 2);
  await host.receive({ ...request, generation: data.missingReservations[0].generation });
  await refresh();
  assert.equal(data.missingReservations.length, 0);
  assert.deepEqual(reservations(home, key).get(id), original);
  await invoke(ids[1], 'release', repo, active.token);
  assert.equal((await invoke(ids[0], 'reserve', repo)).status, 'reserved');
  assert.equal(fs.existsSync(other), false);
});
