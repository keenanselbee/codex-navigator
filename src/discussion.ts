import { open } from 'node:fs/promises';
import * as path from 'node:path';
import { ScopeReport } from './scope-store';
import { sameFilePath } from './platform';

export interface ProjectName { root: string; names: string[] }
const normalize = (value: string) => value.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// One insertion, deletion, substitution, or adjacent transposition. Short names
// require exact spelling, and ties across roots are always left unresolved.
function near(left: string, right: string): boolean {
  if (left === right) { return true; }
  if (Math.min(left.length, right.length) < 5 || Math.abs(left.length - right.length) > 1) { return false; }
  let at = 0;
  while (left[at] === right[at] && at < Math.min(left.length, right.length)) { at++; }
  if (left.length > right.length) { return left.slice(at + 1) === right.slice(at); }
  if (right.length > left.length) { return left.slice(at) === right.slice(at + 1); }
  return left.slice(at + 1) === right.slice(at + 1)
    || left[at] === right[at + 1] && left[at + 1] === right[at] && left.slice(at + 2) === right.slice(at + 2);
}

function userRequest(text: string): string {
  if (/^\s*# Context from my IDE setup:/i.test(text)) {
    const marker = /^## My request:[ \t]*\r?$/m.exec(text);
    return marker ? text.slice(marker.index + marker[0].length).trim() : '';
  }
  if (/^\s*(?:<(?:environment_context|INSTRUCTIONS|recommended_plugins|send_user_message)|# AGENTS\.md instructions)/i.test(text)) { return ''; }
  return text.trim();
}

export function detectDiscussion(text: string, projects: ProjectName[]): string[] | undefined {
  return detectRequestFocus(userRequest(text), projects);
}

// Both the sentence and list passes must treat a quoted alias as one name.
function splitOutsideQuotes(text: string, pattern: RegExp) {
  const parts: string[] = [];
  let start = 0;
  for (const part of text.matchAll(pattern)) {
    if (part[0].startsWith('"')) continue;
    parts.push(text.slice(start, part.index).trim());
    start = part.index + part[0].length;
  }
  parts.push(text.slice(start).trim());
  return parts;
}

// Only accept complete focus requests. Leave mixed instructions to the agent.
function detectRequestFocus(request: string, projects: ProjectName[]): string[] | undefined {
  request = request.trim();
  if (!request || request.length > 512 || /~{3}|`{3}/.test(request)) { return; }
  const prefix = /^(?:(?:ok(?:ay)?|yes)[, ]+)?(?:(?:now|instead|next)[, ]+)?(?:(?:let['\u2019]?s|lelts|ltes|let us|please|can we|could we|can you|could you|i want to|we should)\s+)?(?:(?:focus|focsu|foucs|focs)\s+(?:on|back on)|(?:switch|swich|swtich|move|return)\s+(?:to|back to)|(?:work|working|continue working)\s+on|(?:discuss|revisit|review)|look\s+at|talk\s+about|(?:back|continue)\s+(?:to|with))\s+/i;
  function resolve(name: string) {
    if (name.includes('"')) {
      const literal = /^"([^"]+)"$/.exec(name)?.[1].toLowerCase();
      return new Set(projects.filter(project => project.names.some(alias => alias.toLowerCase() === literal))
        .map(project => project.root));
    }
    // A qualifier such as "Project" may be part of an actual alias.
    const full = normalize(name);
    const allowTypo = !/\band\b/i.test(name);
    const short = full.replace(/^the /, '').replace(/^(?:project|repo(?:sitory)?) /, '')
      .replace(/ (?:project|repo(?:sitory)?)$/, '');
    const exact = new Set<string>(), qualified = new Set<string>(), close = new Set<string>();
    for (const { root, names } of projects) {
      for (const alias of names) {
        const candidate = normalize(alias);
        if (!candidate) { continue; }
        if (full === candidate) { exact.add(root); }
        else if (short === candidate) { qualified.add(root); }
        else if (allowTypo && near(short, candidate)) { close.add(root); }
      }
    }
    return exact.size ? exact : qualified.size ? qualified : close;
  }
  let latest: string[] | undefined;
  for (const value of splitOutsideQuotes(request, /"[^"\r\n]*"|\n+|[.!?]\s+/g)) {
    const cue = prefix.exec(value);
    if (!cue) { return; }
    const target = value.slice(cue[0].length).replace(/[.!?]$/, '').replace(/\s+reply ok$/i, '');
    // An exact unquoted alias containing "and" can identify one project.
    if (!/[,&"]/.test(target)) {
      const whole = resolve(target);
      if (whole.size > 1) { return; }
      if (whole.size === 1) { latest = [...whole]; continue; }
    }
    const names = splitOutsideQuotes(target, /"[^"\r\n]*"|,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/gi);
    if (names.length > 16 || names.some(name => !name)) { return; }
    const roots = new Set<string>();
    for (const name of names) {
      const matches = resolve(name);
      if (matches.size !== 1) { return; }
      roots.add([...matches][0]);
    }
    latest = [...roots];
  }
  return latest;
}

interface Cursor { offset: number; size: number; modified: number; catalog: string; latest?: ScopeReport }
const maxRead = 1024 * 1024;

export class DiscussionReader {
  private cursors = new Map<string, Cursor>();

  async read(filename: string, id: string, projects: ProjectName[]): Promise<ScopeReport | undefined> {
    const file = await open(filename, 'r');
    try {
      const stat = await file.stat();
      const catalog = JSON.stringify(projects);
      let cursor = this.cursors.get(id);
      if (cursor && cursor.catalog === catalog && stat.size === cursor.size && stat.mtimeMs === cursor.modified) { return cursor.latest; }
      if (!cursor || cursor.catalog !== catalog || stat.size < cursor.size || stat.size === cursor.size) {
        cursor = { offset: 0, size: 0, modified: 0, catalog };
      }
      const start = Math.max(cursor.offset, stat.size - maxRead);
      const buffer = Buffer.alloc(Math.min(maxRead, stat.size - start));
      const { bytesRead } = await file.read(buffer, 0, buffer.length, start);
      const bytes = buffer.subarray(0, bytesRead);
      const lastNewline = bytes.lastIndexOf(10);
      let complete = lastNewline < 0 ? '' : bytes.subarray(0, lastNewline).toString('utf8');
      if (start > cursor.offset) { complete = complete.slice(complete.indexOf('\n') + 1); }
      for (const line of complete.split('\n')) {
        if (line.length > 262144) { continue; }
        let record;
        try { record = JSON.parse(line); } catch { continue; }
        const payload = record.payload;
        if (record.type !== 'response_item' || payload?.type !== 'message' || payload.role !== 'user' || !Array.isArray(payload.content)) { continue; }
        const timestamp = Date.parse(record.timestamp);
        if (!Number.isFinite(timestamp) || timestamp > Date.now() + 300000 || timestamp < (cursor.latest?.reportedAt ?? 0)) { continue; }
        // A restriction in one text part applies to the entire user message.
        const parts: string[] = [];
        for (const item of payload.content) {
          if (item?.type === 'input_text' && typeof item.text === 'string') {
            const part = userRequest(item.text);
            if (part) { parts.push(part); }
          }
        }
        const roots = detectRequestFocus(parts.join('\n'), projects);
        if (roots) { cursor.latest = { version: 1, threadId: id, roots, reportedAt: timestamp }; }
      }
      cursor.offset = lastNewline >= 0 ? start + lastNewline + 1 : start;
      cursor.size = stat.size;
      cursor.modified = stat.mtimeMs;
      this.cursors.delete(id);
      this.cursors.set(id, cursor);
      if (this.cursors.size > 64) { this.cursors.delete(this.cursors.keys().next().value!); }
      return cursor.latest;
    } finally { await file.close(); }
  }
}

export function projectNames(roots: string[], folders: { fsPath: string; name: string }[]): ProjectName[] {
  return roots.slice(0, 500).map(root => ({ root, names: [...new Set([path.basename(root), ...folders.filter(folder => sameFilePath(folder.fsPath, root)).map(folder => folder.name)])] }));
}
