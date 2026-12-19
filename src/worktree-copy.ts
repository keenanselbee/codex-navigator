import { constants } from 'node:fs';
import { lstat, mkdir, open, realpath, unlink, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { folderKey, gitRead, repositoryIdentity, setStagedEntries } from './dashboard-data';

export async function localChanges(root: string) {
  const raw = await gitRead(root, ['status', '--porcelain=v2', '-z', '--no-renames', '--ignore-submodules=none', '-uall']);
  const entries = raw.split('\0').filter(Boolean);
  const untracked = entries.filter(e => e.startsWith('? ')).map(e => e.slice(2));
  const tracked = entries.length - untracked.length;
  // Regular files only. Conflicts, submodules, links, and unrepresentable names
  // should still allow the independent, committed checkout.
  const supported = !raw.includes('\ufffd') && entries.every(e => e.startsWith('? ') ? !e.endsWith('/')
    : /^1 [MAD.][MD.] N\.\.\.(?: (?:100644|100755|000000)){3} /.test(e));
  return { raw, tracked, untracked, supported };
}

type Changes = Awaited<ReturnType<typeof localChanges>>;
interface SavedFile { name: string; tracked: boolean; bytes?: Buffer; mode?: number }

async function safePath(root: string, name: string, createParents: boolean) {
  const parts = name.split('/');
  if (parts.some(part => !part || part === '..' || part === '.' || /^\.git$/i.test(part) || /[\\:]/.test(part))) {
    throw Error('Unsupported path');
  }
  let parent = root;
  for (const part of parts.slice(0, -1)) {
    parent = path.join(parent, part);
    if (createParents) {
      try { await mkdir(parent); } catch (error: any) { if (error.code !== 'EEXIST') throw error; }
    }
    if (!(await lstat(parent)).isDirectory()) throw Error('Unexpected parent');
  }
  if (folderKey(await realpath(parent)) !== folderKey(parent)) throw Error('Linked parent');
  return path.join(parent, parts.at(-1)!);
}

// Capture saved bytes separately from the staged blob IDs. Reapplying a text
// patch can normalize line endings or run filters, changing the copied files.
export async function captureChanges(root: string, head: string, preview: Changes) {
  const fresh = await localChanges(root);
  if (!fresh.supported || fresh.raw !== preview.raw || (await gitRead(root, ['rev-parse', 'HEAD'])).trim() !== head) {
    throw Error('Changed source');
  }
  const files: SavedFile[] = [], index: string[] = [];
  let remaining = 64 * 1024 * 1024;
  for (const entry of fresh.raw.split('\0')) {
    if (!entry) continue;
    const record = entry.split(' '), known = record[0] === '1';
    const name = known ? record.slice(8).join(' ') : entry.slice(2);
    const tracked = known && record[3] !== '000000';
    // Porcelain v2 contains the exact staged mode and object ID. Both Git
    // worktrees share an object database, but have independent indexes.
    if (known && record[1][0] !== '.') index.push(record[4] + ' ' + record[7] + '\t' + name + '\0');
    if (known && record[5] === '000000') {
      if (tracked) files.push({ name, tracked });
      continue;
    }
    const source = await safePath(root, name, false);
    const info = await lstat(source);
    if (!info.isFile() || info.size > remaining) throw Error('Unsupported or oversized file');
    const handle = await open(source, constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
    try {
      const stat = await handle.stat();
      if (info.dev !== stat.dev || info.ino !== stat.ino || info.size !== stat.size) throw Error('File changed');
      const bytes = Buffer.alloc(info.size);
      const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
      const after = await handle.stat();
      if (bytesRead !== bytes.length || after.size !== bytes.length || after.mtimeMs !== stat.mtimeMs) throw Error('File changed');
      files.push({ name, tracked, bytes, mode: info.mode & 0o777 });
      remaining -= bytes.length;
    } finally { await handle.close(); }
  }
  if ((await localChanges(root)).raw !== preview.raw) throw Error('Source changed');
  return { root, head, key: await repositoryIdentity(root), index: index.join(''), files };
}

export async function applyChanges(destination: string, snapshot: Awaited<ReturnType<typeof captureChanges>>) {
  if (folderKey(snapshot.root) === folderKey(destination) || folderKey(await realpath(destination)) !== folderKey(destination)
      || await repositoryIdentity(destination) !== snapshot.key
      || (await gitRead(destination, ['rev-parse', 'HEAD'])).trim() !== snapshot.head
      || (await localChanges(destination)).raw) throw Error('Unexpected destination');
  // Only replace files present in the verified fresh checkout. New files must
  // never overwrite local content, even when a worktree copy rule brought it in.
  for (const file of snapshot.files) {
    const target = await safePath(destination, file.name, !file.tracked);
    if (file.tracked) {
      if (!(await lstat(target)).isFile()) throw Error('Unexpected target');
      await unlink(target);
    }
    if (file.bytes) await writeFile(target, file.bytes, { flag: 'wx', mode: file.mode });
  }
  if (snapshot.index) await setStagedEntries(destination, snapshot.index);
}
