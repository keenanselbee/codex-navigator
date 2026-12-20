import { open, opendir, mkdir, rename, unlink, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import { randomUUID } from 'node:crypto';
import { threadIdPattern } from './history';

export const codexHome = () => process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
export interface ScopeReport { version: 1; threadId: string; roots: string[]; reportedAt: number }
export interface SessionMetadata { id: string; cwd: string; source: string }

export function parseScopeReport(value: unknown, id: string): ScopeReport | undefined {
  if (!value || typeof value !== 'object' || !threadIdPattern.test(id)) { return; }
  const report = value as ScopeReport;
  if (report.version !== 1 || report.threadId !== id || !Array.isArray(report.roots) || report.roots.length > 16
    || !report.roots.every(root => typeof root === 'string' && root.length <= 4096 && path.isAbsolute(root) && !/[\r\n\0]/.test(root))
    || !Number.isSafeInteger(report.reportedAt) || report.reportedAt < 0 || report.reportedAt > Date.now() + 300000) { return; }
  return { version: 1, threadId: id, roots: [...report.roots], reportedAt: report.reportedAt };
}

export async function readScopeReport(home: string, id: string, kind: 'reports' | 'corrections' = 'reports'): Promise<ScopeReport | undefined> {
  if (!threadIdPattern.test(id)) { return; }
  try {
    const file = await open(path.join(home, 'codex-navigator', kind, id + '.json'), 'r');
    try {
      if ((await file.stat()).size > 65536) { return; }
      return parseScopeReport(JSON.parse(await file.readFile('utf8')), id);
    } finally { await file.close(); }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT' || error instanceof SyntaxError) { return; }
    throw error;
  }
}

export async function writeScopeReport(home: string, id: string, roots: string[], kind: 'reports' | 'corrections' = 'reports'): Promise<boolean> {
  // A newer discussion or manual choice can supersede the last report without
  // changing its file. Each explicit report must carry its own timestamp.
  const record = parseScopeReport({ version: 1, threadId: id, roots, reportedAt: Date.now() }, id);
  if (!record) { throw new Error('Invalid scope report.'); }
  const directory = path.join(home, 'codex-navigator', kind);
  await mkdir(directory, { recursive: true });
  const temporary = path.join(directory, id + '.' + randomUUID() + '.pending');
  await writeFile(temporary, JSON.stringify(record), { flag: 'wx' });
  try {
    // A Windows reader or scanner can briefly hold the old report. Retry the
    // atomic replacement, never delete the destination or publish partial JSON.
    for (let attempt = 0; ; attempt++) {
      try { await rename(temporary, path.join(directory, id + '.json')); break; }
      catch (error) {
        if (attempt >= 3 || !['EPERM', 'EBUSY', 'EACCES'].includes((error as NodeJS.ErrnoException).code ?? '')) { throw error; }
        await new Promise(resolve => setTimeout(resolve, 25 * (attempt + 1)));
      }
    }
  }
  finally { await unlink(temporary).catch(() => {}); }
  return true;
}

// Rotated transcripts append a rollout ID after the conversation ID.
export function sessionThreadId(filename: string): string | undefined {
  return /(?:^|[-\\/])([0-9a-f-]{36})(?:_[0-9a-f-]{36})?\.jsonl$/i.exec(filename)?.[1];
}

export class SessionSearchLimitError extends Error {
  constructor() { super('Session search exceeded 200,000 entries. Check the local sessions folder.'); }
}

// Index only standard session directory names; never parse conversation bodies.
// Limit traversal so a malformed or unusually large store cannot monopolize the host.
export class SessionIndex {
  private files = new Map<string, string>();
  private metadata = new Map<string, SessionMetadata>();
  private indexedAt = 0;
  private indexing?: Promise<void>;
  private retryAt = 0;
  constructor(private home: string, private onlyId?: string) {}

  // One-shot helpers need only one filename, even in a large session store.
  static lookup(home: string, id: string) {
    return new SessionIndex(home, id).get(id);
  }

  invalidate() { this.indexedAt = 0; }

  async fileFor(id: string): Promise<string | undefined> {
    return await this.get(id) ? this.files.get(id) : undefined;
  }

  private async refresh() {
    const files = new Map<string, string>();
    let remaining = 200000;
    const visit = async (directory: string, depth: number): Promise<void> => {
      let entries;
      try { entries = await opendir(directory, { bufferSize: 128 }); }
      catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') { return; } throw error; }
      for await (const entry of entries) {
        // A truncated result could verify an older rollout of the same chat.
        if (--remaining < 0) throw new SessionSearchLimitError();
        if (entry.isDirectory() && depth < 3 && /^\d{2,4}$/.test(entry.name)) {
          await visit(path.join(directory, entry.name), depth + 1);
        } else if (entry.isFile()) {
          if (this.onlyId && !entry.name.includes(this.onlyId)) continue;
          const threadId = sessionThreadId(entry.name);
          if (threadId && (!this.onlyId || threadId === this.onlyId) && threadIdPattern.test(threadId)) {
            const previous = files.get(threadId);
            // Rollout filenames begin with their creation timestamp. Old files
            // may be touched later, so modification time does not select a turn.
            if (!previous || entry.name > path.basename(previous)) files.set(threadId, path.join(directory, entry.name));
          }
        }
      }
    };
    await visit(path.join(this.home, 'sessions'), 0);
    for (const cachedId of this.metadata.keys()) {
      if (files.get(cachedId) !== this.files.get(cachedId)) this.metadata.delete(cachedId);
    }
    this.files = files;
  }

  async get(id: string): Promise<SessionMetadata | undefined> {
    if (!threadIdPattern.test(id)) { return; }
    // A watcher can invalidate the index on every new rollout. Never let it
    // trigger repeated full scans or return previously cached metadata on failure.
    if (Date.now() < this.retryAt) throw new SessionSearchLimitError();
    if (!this.indexing && (!this.indexedAt || Date.now() - this.indexedAt > 30000)) {
      this.indexedAt = Date.now();
      this.indexing = this.refresh().catch(error => {
        this.invalidate();
        if (error instanceof SessionSearchLimitError) this.retryAt = Date.now() + 30000;
        throw error;
      }).finally(() => { this.indexing = undefined; });
    }
    if (this.indexing) await this.indexing;
    if (this.metadata.has(id)) return this.metadata.get(id);
    const filename = this.files.get(id);
    if (!filename) { return; }
    let file;
    try { file = await open(filename, 'r'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') { return; } throw error; }
    try {
      const buffer = Buffer.alloc(256 * 1024);
      const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
      const firstLine = buffer.subarray(0, bytesRead).toString('utf8').split('\n', 1)[0];
      const record = JSON.parse(firstLine);
      const value = record.payload;
      if (record.type !== 'session_meta' || value?.id !== id || typeof value.cwd !== 'string' || !path.isAbsolute(value.cwd)
        || value.source !== 'vscode') { return; }
      const metadata = { id, cwd: value.cwd as string, source: 'vscode' };
      this.metadata.set(id, metadata);
      return metadata;
    } catch (error) { if (error instanceof SyntaxError) { return; } throw error; }
    finally { await file.close(); }
  }
}

export async function reportedThreadIds(home: string, kind: 'reports' | 'corrections' = 'reports'): Promise<string[]> {
  const ids: string[] = [];
  try {
    const directory = await opendir(path.join(home, 'codex-navigator', kind));
    for await (const entry of directory) {
      if (ids.length >= 2000) { break; }
      const id = entry.name.replace(/\.json$/, '');
      if (entry.isFile() && entry.name.endsWith('.json') && threadIdPattern.test(id)) { ids.push(id); }
    }
  } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') { throw error; } }
  return ids;
}
