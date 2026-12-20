import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, readdir, realpath } from 'node:fs/promises';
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

export async function readOverview(root: string, head: string, signal?: AbortSignal): Promise<Overview> {
  if (!head) return { files: [], history: [] };
  const [tree, log] = await Promise.all([
    gitRead(root, ['ls-tree', '-rlz', head], signal),
    gitRead(root, ['log', '-12', '--no-renames', '--format=%x00%H%x00%aI%x00%s', '--name-only', '-z', head], signal),
  ]);
  const history: Commit[] = [];
  const recent = new Map<string, Commit>();
  const tokens = log.split('\0');
  for (let i = 0; i < tokens.length; i++) {
    if (!tokens[i] && /^[a-f0-9]{40,64}$/.test(tokens[i + 1])) {
      history.push([tokens[++i].slice(0, 9), tokens[++i], tokens[++i], []]);
    } else if (tokens[i] && history.length) {
      const last = history[history.length - 1];
      const file = tokens[i].replace(/^\n/, '');
      last[3].push(file);
      if (!recent.has(file)) recent.set(file, last);
    }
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

// Retain only aggregated counts, including a type for special extensionless files.
export async function diskStats(root: string, signal: AbortSignal): Promise<DiskStats> {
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
  return { at: Date.now(), skipped, groups: Array.from(groups.values()) };
}
