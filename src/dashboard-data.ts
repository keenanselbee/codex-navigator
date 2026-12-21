import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, opendir, readdir, realpath } from 'node:fs/promises';
import * as path from 'node:path';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const normalized = (p: string) => process.platform === 'win32' ? path.normalize(p).toLowerCase() : path.normalize(p);
export const folderKey = (root: string) => createHash('sha256').update(normalized(root)).digest('hex');
const shortRef = (ref: string) => ref.replace(/^refs\/heads\//, '');

export function gitRead(root: string, args: string[], signal?: AbortSignal) {
  return runGit(root, args, signal);
}

export function setStagedEntries(root: string, entries: string) {
  return runGit(root, ['update-index', '-z', '--index-info'], undefined, entries);
}

async function runGit(root: string, args: string[], signal?: AbortSignal, input?: string): Promise<string> {
  if (['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE'].some(key => process.env[key])) {
    throw Error('Check Git environment overrides.');
  }
  const command = execute('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false', ...args], {
    cwd: root, windowsHide: true, timeout: 12000, maxBuffer: 12 * 1024 * 1024, signal, encoding: 'utf8',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1' },
  });
  if (input) {
    const stream = command.child.stdin!;
    stream.on('error', () => { /* Git can close stdin before reporting a failure. */ });
    stream.end(input);
  }
  return (await command).stdout;
}

export interface Folder {
  root: string; branch: string; head: string; original: boolean; locked: boolean;
}
export interface FolderState extends Folder {
  edits: string[]; committed: string[]; ahead: number; behind: number; upstream?: string; unavailable?: boolean;
  checkout?: string;
}
export type Commit = [string, string, string, string[]];
export type Tracked = [string, number, string, string];
export interface Overview { files: Tracked[]; history: Commit[] }
export interface DiskStats { at: number; groups: [string, string, number, number, string?][]; skipped: number }

export function parseFolders(raw: string) {
  const folders: Folder[] = [];
  let stale = 0;
  for (const [i, record] of raw.split('\0\0').entries()) {
    if (!record) continue;
    const values = record.split('\0');
    const field = (key: string) => values.find(v => v.startsWith(key + ' '))?.slice(key.length + 1) ?? '';
    const root = field('worktree');
    if (!path.isAbsolute(root) || values.includes('bare')) continue;
    if (values.some(v => /^prunable(?: |$)/.test(v))) { stale++; continue; }
    const head = field('HEAD');
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(head)) { stale++; continue; }
    folders.push({ root: path.normalize(root), head: /^0+$/.test(head) ? '' : head,
      branch: shortRef(field('branch')), original: i === 0, locked: values.some(v => /^locked(?: |$)/.test(v)) });
  }
  return { folders, stale };
}

export async function checkoutIdentity(root: string, signal?: AbortSignal) {
  const result = await gitRead(root, ['rev-parse', '--path-format=absolute', '--show-toplevel',
    '--git-common-dir', '--absolute-git-dir'], signal);
  const [top, common, admin, extra] = result.replace(/\r?\n$/, '').split(/\r?\n/);
  if (!common || !admin || extra !== undefined || normalized(await realpath(top)) !== normalized(await realpath(root))) {
    throw Error('Not an exact Git root.');
  }
  // Git keeps the linked checkout's administrative directory across worktree moves.
  const repo = folderKey(await realpath(common));
  return { repo, checkout: admin === common ? repo : folderKey(await realpath(admin)) };
}

export async function repositoryIdentity(root: string, signal?: AbortSignal) {
  return (await checkoutIdentity(root, signal)).repo;
}

export async function listWorktrees(root: string, signal?: AbortSignal) {
  const result = parseFolders(await gitRead(root, ['worktree', 'list', '--porcelain', '-z'], signal));
  // Recovery must include registered folders beyond the dashboard's inspection limit.
  return { ...result, registered: new Map(result.folders.map(folder => [folderKey(folder.root), folder.root])) };
}

export async function workFolders(root: string, signal?: AbortSignal) {
  const result = await listWorktrees(root, signal);
  const selected = result.folders.find(f => folderKey(f.root) === folderKey(root));
  if (!selected) throw Error('Checkout unavailable.');
  const primary = result.folders.find(f => f.original);
  const identity = await checkoutIdentity(root, signal);
  const key = identity.repo;
  const states: FolderState[] = [];
  const originalOverlaps = new Set<string>();
  // Bound work for repositories with large numbers of historical checkouts.
  const inspected = result.folders.slice(0, 12);
  if (!inspected.includes(selected)) inspected[inspected.length - 1] = selected;
  for (const folder of inspected) {
    signal?.throwIfAborted();
    const state: FolderState = { ...folder, edits: [], committed: [], ahead: 0, behind: 0 };
    try {
      const current = folder === selected ? identity : await checkoutIdentity(folder.root, signal);
      if (current.repo !== key) throw Error('Unrelated folder.');
      state.checkout = current.checkout;
      const status = await gitRead(folder.root, ['status', '--porcelain=v2', '-z', '--branch', '--no-renames', '-uall'], signal);
      for (const entry of status.split('\0')) {
        if (entry.startsWith('# branch.upstream ')) state.upstream = entry.slice(18);
        if (entry.startsWith('# branch.ab ')) {
          const [, , ahead, behind] = entry.split(' ');
          state.ahead = Number(ahead); state.behind = -Number(behind);
        }
        if (entry.startsWith('? ')) state.edits.push(entry.slice(2));
        if (/^[1u] /.test(entry)) state.edits.push(entry.split(' ').slice(entry[0] === '1' ? 8 : 10).join(' '));
      }
      if (!folder.original && primary?.head && folder.head && primary.head !== folder.head) {
        const changes = async (from: string, to: string) => (await gitRead(root, [
          'diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z', from + '...' + to,
        ], signal)).split('\0').filter(Boolean);
        state.committed = await changes(primary.head, folder.head);
        // Compare each pair at its own merge base. Unrelated original commits
        // should not appear as pending work in every linked checkout.
        const pending = new Set([...state.edits, ...state.committed]);
        if (pending.size) {
          for (const file of await changes(folder.head, primary.head)) {
            if (pending.has(file)) originalOverlaps.add(file);
          }
        }
      }
    } catch { signal?.throwIfAborted(); state.unavailable = true; }
    states.push(state);
  }
  const original = states.find(state => state.original);
  if (original) original.committed = [...originalOverlaps];
  return { key, selected, states, registered: result.registered, stale: result.stale, omitted: result.folders.length - inspected.length };
}

export async function readFileHistory(root: string, head: string, range: string, signal?: AbortSignal) {
  if (!['12', '30', '7d', '30d', '90d'].includes(range)) throw Error('Unknown history range');
  const history: Commit[] = [];
  if (!head) return { history, limited: false };
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(head)) throw Error('Invalid commit');
  const dateRange = range.endsWith('d');
  const bounds = dateRange ? ['-121', '--since=' + range.slice(0, -1) + '.days.ago'] : ['-' + range];
  const log = await gitRead(root, ['log', ...bounds, '--no-renames', '--format=%x00%H%x00%cI%x00%s',
    '--name-only', '-z', head, '--'], signal);
  const tokens = log.split('\0');
  for (let i = 0; i < tokens.length; i++) {
    if (!tokens[i] && /^[a-f0-9]{40,64}$/.test(tokens[i + 1])) {
      history.push([tokens[++i].slice(0, 9), tokens[++i], tokens[++i], []]);
    } else if (tokens[i] && history.length) {
      const last = history[history.length - 1];
      const file = tokens[i].replace(/^\n/, '');
      last[3].push(file);
    }
  }
  return { history: history.slice(0, 120), limited: history.length > 120 };
}

export async function readOverview(root: string, head: string, signal?: AbortSignal): Promise<Overview> {
  if (!head) return { files: [], history: [] };
  const [tree, { history }] = await Promise.all([
    gitRead(root, ['ls-tree', '-rlz', head], signal),
    readFileHistory(root, head, '12', signal),
  ]);
  const recent = new Map<string, Commit>();
  for (const commit of history) {
    for (const file of commit[3]) if (!recent.has(file)) recent.set(file, commit);
  }
  const files: Tracked[] = [];
  for (const entry of tree.split('\0')) {
    const tab = entry.indexOf('\t');
    if (tab < 0) continue;
    const length = Number(entry.slice(0, tab).split(' ').at(-1));
    if (!Number.isFinite(length)) continue;
    const name = entry.slice(tab + 1), commit = recent.get(name);
    files.push([name, length, commit?.[1] ?? '', commit?.[0] ?? '']);
  }
  return { files, history };
}

// Accept only ordinary, checkout-relative files and folders. A path shown in
// a previous snapshot might have become a symlink or junction since then.
export async function checkedDashboardPath(root: string, relative: string, directory: boolean) {
  if (typeof relative !== 'string') throw Error('Invalid path');
  const parts = relative ? relative.split('/') : [];
  if (directory && parts.length && parts.pop() !== '') throw Error('Expected a folder');
  if (!directory && !parts.length) throw Error('Expected a file');
  let current = await realpath(root);
  for (const [i, name] of parts.entries()) {
    if (!name || /[\\:\0]/.test(name) || /^(?:\.{1,2}|\.git)$/i.test(name)
      || (process.platform === 'win32' && /[. ]$/.test(name))) throw Error('Invalid path');
    current = path.join(current, name);
    const info = await lstat(current);
    if (info.isSymbolicLink() || (directory || i < parts.length - 1 ? !info.isDirectory() : !info.isFile())) {
      throw Error('Unavailable path');
    }
  }
  if (normalized(await realpath(current)) !== normalized(current)) throw Error('Path changed');
  return current;
}

// A separate, bounded scan for a single open dialog. Do not persist names
// of ignored files or enumerate a link target.
export async function readDiskFolder(root: string, folder: string, signal: AbortSignal) {
  type Entry = [string, number, number, boolean];
  const base = await checkedDashboardPath(root, folder, true);
  const entries: Entry[] = [];
  const stack: [string, Entry?][] = [[base]];
  const deadline = Date.now() + 6000;
  let visited = 0, count = 0, bytes = 0, skipped = 0, limited = false;
  scan: while (stack.length) {
    signal.throwIfAborted();
    const [dir, parent] = stack.pop()!;
    try {
      if (!(await lstat(dir)).isDirectory() || normalized(await realpath(dir)) !== normalized(dir)) {
        skipped++;
        continue;
      }
      for await (const item of await opendir(dir)) {
        signal.throwIfAborted();
        if (++visited > 25000 || Date.now() > deadline) { limited = true; break scan; }
        if (item.name.toLowerCase() === '.git' || item.isSymbolicLink()) continue;
        const filename = path.join(dir, item.name);
        if (item.isDirectory()) {
          const row: Entry = parent ?? [folder + item.name + '/', 0, 0, true];
          if (!parent) entries.push(row);
          stack.push([filename, row]);
        } else if (item.isFile()) {
          const info = await lstat(filename).catch(() => undefined);
          if (!info?.isFile()) { skipped++; continue; }
          bytes += info.size;
          count++;
          if (parent) { parent[1] += info.size; parent[2]++; }
          else entries.push([folder + item.name, info.size, 1, false]);
        }
      }
    } catch { signal.throwIfAborted(); skipped++; }
  }
  entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return { folder, entries: entries.slice(0, 300), bytes, count, skipped, limited,
    omitted: Math.max(0, entries.length - 300) };
}

// Only totals are persisted. Bound the optional, panel-local list by both
// file count and path length. Trim batches so a large scan stays linear.
export async function diskStats(root: string, signal: AbortSignal, files?: [string, number][]): Promise<DiskStats> {
  const maxFiles = 10000;
  const trim = () => {
    if (!files) return;
    files.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    files.length = Math.min(files.length, maxFiles);
  };
  const directories = [root], groups = new Map<string, DiskStats['groups'][number]>();
  let skipped = 0;
  while (directories.length) {
    signal.throwIfAborted();
    const directory = directories.pop()!;
    const entries = await readdir(directory, { withFileTypes: true }).catch(() => { skipped++; return []; });
    for (let i = 0; i < entries.length; i += 12) {
      signal.throwIfAborted();
      await Promise.all(entries.slice(i, i + 12).map(async entry => {
        if (entry.name.toLowerCase() === '.git' || entry.isSymbolicLink()) return;
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) { directories.push(file); return; }
        if (!entry.isFile()) return;
        const info = await lstat(file).catch(() => undefined);
        if (!info?.isFile()) { skipped++; return; }
        if (files && (files.length < maxFiles || info.size >= files[maxFiles - 1][1])) {
          files.push([path.relative(root, file).split(path.sep).join('/'), info.size]);
          if (files.length === maxFiles || files.length === 2 * maxFiles) trim();
        }
        const folder = directory === root ? '' : path.relative(root, directory).split(path.sep)[0];
        const ext = path.extname(entry.name).toLowerCase();
        const special = ext ? undefined : /^(license|notice|readme)$/i.test(entry.name) ? 'Docs'
          : /^\.(gitignore|vscodeignore|editorconfig|gitattributes)$/i.test(entry.name) ? 'Config' : undefined;
        const key = folder + '\0' + ext + '\0' + (special ?? '');
        if (!groups.has(key)) groups.set(key, special ? [folder, ext, 0, 0, special] : [folder, ext, 0, 0]);
        const group = groups.get(key)!;
        group[2]++; group[3] += info.size;
      }));
    }
  }
  if (files) {
    trim();
    let remaining = 1024 * 1024;
    const end = files.findIndex(([name]) => (remaining -= name.length) < 0);
    if (end >= 0) files.length = end;
  }
  return { at: Date.now(), skipped, groups: Array.from(groups.values()) };
}
