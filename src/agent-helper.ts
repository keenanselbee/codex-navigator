import * as fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import * as path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { codexHome } from './scope-store';
import { shellArgument } from './platform';

const begin = '<!-- codex-navigator:start -->';
const end = '<!-- codex-navigator:end -->';
const labelsBegin = '<!-- codex-navigator-labels:start -->';
const labelsEnd = '<!-- codex-navigator-labels:end -->';
const reserveBegin = '<!-- codex-navigator-reservations:start -->';
const reserveEnd = '<!-- codex-navigator-reservations:end -->';

function markdownCode(value: string): string {
  const length = Math.max(0, ...Array.from(value.matchAll(/`+/g), match => match[0].length)) + 1;
  const delimiter = '`'.repeat(length);
  return `${delimiter} ${value} ${delimiter}`;
}

function effectiveInstructions(home: string): string {
  const override = path.join(home, 'AGENTS.override.md');
  return fs.lstatSync(override, { throwIfNoEntry: false }) && fs.readFileSync(override, 'utf8').trim() ? override : path.join(home, 'AGENTS.md');
}

interface ManagedBlock {
  start: number;
  end: number;
}

// The marker names are public. Also require the feature's heading, scope,
// and helper invocation before treating a marked region as generated text.
function managedBody(open: string, body: string) {
  if (open === reserveBegin) {
    const lines = body.trim().split(/\r?\n/);
    return lines.length === 8 && lines[0] === '## Codex Navigator folder reservations'
      && !lines[1] && lines[2] === 'Local VS Code chats, main agent only. Never override CODEX_THREAD_ID.'
      && !lines[3] && lines.slice(4).every(line => line.startsWith('- '))
      && ['reserve', 'check', 'release'].every((command, i) => {
        const line = lines[[4, 5, 7][i]];
        return /run `+ *node .*?[\\/]codex-navigator[\\/]work-reservation\.js["'] /.test(line)
          && line.includes(' ' + command + ' "<exact Git root>"');
      }) ? 'current' : false;
  }
  const labels = open === labelsBegin;
  const heading = labels ? '## Codex Navigator automatic labels' : '## Codex Navigator project instructions';
  const command = labels ? /[\\/]codex-navigator[\\/]report-scope\.js["'] "<primary Git root>" "<optional related Git root>"/
    : /[\\/]codex-navigator[\\/]routing\.js["'] --target "<exact Git root>"/;
  const lines = body.trim().split(/\r?\n/);
  const padded = labels && /^<!-- codex-navigator-labels:padding=[012] -->$/.test(lines[0]);
  if (padded) { lines.shift(); }
  if (lines[0] !== heading || lines[1] !== '') { return false; }
  const scope = lines[2] ?? '';
  // The original release used one paragraph for labels and a bullet for routing.
  const original = scope.startsWith('For local VS Code chats, main agent only.');
  if (original) {
    if (lines.length !== (labels ? 3 : 5)) { return false; }
  } else if (scope !== 'Local VS Code chats, main agent only. Never override CODEX_THREAD_ID.'
    || lines.length !== (labels ? 8 : 10) || lines[3] !== '' || !lines.slice(4).every(line => line.startsWith('- '))) { return false; }
  const invocation = lines[original ? (labels ? 2 : 4) : 5];
  if (!/run `+ *node /.test(invocation) || !command.test(invocation)) { return false; }
  return original || padded ? 'legacy' : 'current';
}

function scanInstructions(text: string, filename: string) {
  const blocks = new Map<string, ManagedBlock>();
  const pairs = new Map([[begin, end], [labelsBegin, labelsEnd], [reserveBegin, reserveEnd]]);
  const ends = new Set(pairs.values());
  let active: { open: string; start: number } | undefined;
  let fence = '';
  let literalEnd = '';
  function ambiguous(): never {
    throw new Error('Ambiguous Navigator instruction markers. Check the managed blocks in ' + filename + ' before setup.');
  }

  // Only standalone, unquoted markers at the left margin can claim a block.
  // Keep offsets into the original string so user text is never reserialised.
  let offset = text.startsWith('\uFEFF') ? 1 : 0;
  for (const raw of text.slice(offset).split('\n')) {
    const start = offset;
    offset += raw.length + 1;
    const line = raw.replace(/\r$/, '');
    const delimiter = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (delimiter && delimiter[1].startsWith(fence) && !delimiter[2].trim()) { fence = ''; }
      continue;
    }
    if (!literalEnd && delimiter && (delimiter[1][0] === '~' || !delimiter[2].includes('`'))) {
      fence = delimiter[1];
      continue;
    }
    // A verbatim copy has a valid body too. Refuse markers nested inside a
    // literal example, including across lines. Ignore delimiters in managed text.
    if (!active) {
      if (literalEnd && (pairs.has(line) || ends.has(line))) { ambiguous(); }
      for (const [token] of line.matchAll(/`+|<!--|-->|<\/?(?:pre|textarea|script|style|code)(?=[\s>]|$)/gi)) {
        const tag = token.toLowerCase();
        if (literalEnd) {
          if (tag === literalEnd) { literalEnd = ''; }
        } else if (tag === '<!--') { literalEnd = '-->'; }
        else if (tag.startsWith('`')) { literalEnd = tag; }
        else if (tag.startsWith('<') && !tag.startsWith('</')) { literalEnd = '</' + tag.slice(1); }
      }
    }
    if (pairs.has(line)) {
      if (active || blocks.has(line)) { ambiguous(); }
      active = { open: line, start };
    } else if (ends.has(line)) {
      if (!active || pairs.get(active.open) !== line) { ambiguous(); }
      const body = text.slice(active.start + active.open.length, start);
      const format = managedBody(active.open, body);
      if (!format) { ambiguous(); }
      // Older blocks did not claim any surrounding whitespace.
      blocks.set(active.open, { start: active.start, end: format === 'legacy' ? start + line.length : Math.min(offset, text.length) });
      active = undefined;
    } else if (/^(?:<!-- codex-navigator(?:-labels|-reservations)?:(?:start|end) -->[ \t]*)+$/.test(line)) {
      ambiguous();
    }
  }
  if (active) { ambiguous(); }
  if (literalEnd) { throw new Error('Close the literal example in ' + filename + ' before setup.'); }
  return { blocks, unclosedFence: !!fence };
}

function instructionSnapshot(home: string) {
  const instructions = effectiveInstructions(home);
  const exists = !!fs.lstatSync(instructions, { throwIfNoEntry: false });
  const target = exists ? fs.realpathSync(instructions) : instructions;
  const bytes = exists ? fs.readFileSync(instructions) : Buffer.alloc(0);
  const before = bytes.toString('utf8');
  if (!Buffer.from(before).equals(bytes) || before.includes('\0')) {
    throw new Error('Global instructions must be UTF-8. Check the file encoding before setup.');
  }
  return { instructions, target, exists, before, ...scanInstructions(before, instructions) };
}

function replaceBlock(snapshot: ReturnType<typeof instructionSnapshot>, open: string, block: string): string {
  const { before, blocks, unclosedFence } = snapshot;
  const range = blocks.get(open);
  const newline = before.match(/\r?\n/)?.[0] ?? '\n';
  const content = block.replace(/\r?\n/g, newline);
  if (range) {
    return before.slice(0, range.start) + content + before.slice(range.end);
  }
  if (!content) { return before; }
  if (unclosedFence) { throw new Error('Close the Markdown code fence in ' + snapshot.instructions + ' before setup.'); }
  if (open === begin) { return before + (before && !before.endsWith('\n') ? newline : '') + content; }
  // Insert removable guidance as complete lines. If the last user line is unterminated, insert
  // before the first line instead of adding whitespace to the user's text.
  const at = before.endsWith('\n') ? before.length : before.startsWith('\uFEFF') ? 1 : 0;
  return before.slice(0, at) + content + before.slice(at);
}

type Snapshot = ReturnType<typeof instructionSnapshot>;

export function checkSnapshot(expected: Snapshot, current = instructionSnapshot(path.dirname(expected.instructions))) {
  if (current.instructions !== expected.instructions || current.target !== expected.target
    || current.exists !== expected.exists || current.before !== expected.before) {
    throw new Error('Global instructions changed during setup. Refresh setup before continuing.');
  }
}

// Install dependencies before callers. A failed upgrade must leave the old
// entry point usable with the backward-compatible modules published so far.
const commonFiles = ['history.js', 'model.js', 'scope-store.js', 'report-scope.js'];
function prepareHelper(home: string, open: string, block: string, fallback?: string) {
  const snapshot = instructionSnapshot(home);
  const destination = path.join(home, 'codex-navigator');
  const files = !block ? [] : open === reserveBegin
    ? ['history.js', 'scope-store.js', 'platform.js', 'dashboard-data.js', 'agent-helper.js', 'work-reservation.js']
    : fallback ? [...commonFiles, 'routing-config.js', 'routing.js'] : commonFiles;
  const sources = files.map(name => ({ name, bytes: fs.readFileSync(path.join(__dirname, name)) }));
  if (fallback) { sources.push({ name: 'fallback.md', bytes: Buffer.from(fallback, 'utf8') }); }
  const after = replaceBlock(snapshot, open, block);
  return { home, destination, ...snapshot, present: snapshot.blocks.has(open),
    helper: path.join(destination, open === reserveBegin ? 'work-reservation.js' : 'report-scope.js'), after, sources };
}

export function prepareAgentHelper(home = codexHome()) {
  home = path.resolve(home);
  const destination = path.join(home, 'codex-navigator');
  const fallbackFile = path.join(destination, 'fallback.md');
  const block = `${begin}
## Codex Navigator project instructions

Local VS Code chats, main agent only. Never override CODEX_THREAD_ID.

- Explicit user focus overrides labels. Ignore incidental mentions and unrelated tabs.
- Before project work or a focus change, run ${markdownCode(`node ${shellArgument(path.join(destination, 'routing.js'))} --target "<exact Git root>"`)}. Run separately for each repository. Omit \`--target\` only for unknown roots.
- For each newly relevant directory, add \`--file "<absolute file>"\` for a target inside it. Reuse unchanged routes and reads within the task.
- If enabled, read returned files in order and respect each scope. Paths alone do not prove reading. Routing changes neither cwd nor permissions.
- Use ordinary instructions for disabled or unmatched scopes. Report missing rules, invalid settings, or conflicts without guessing.
- Only for a missing or inoperable helper, read ${markdownCode(fallbackFile)}. If missing, report it and use available guidance.
${end}
`;
  const fallback = `Routing recovery
================

Read this file only when Navigator routing fails or is unavailable. Do not load it
after a routing decision, conflict, or configuration error. This guide uses
saved configuration without running Node. It changes no settings or instructions.

- If the helper is missing or cannot run, read the JSON profiles in ${markdownCode(path.join(destination, 'routing-config'))} directly with available file tools. They persist the last observed workspace settings; do not execute their contents. If no profile matches, use ordinary project instruction discovery.
- For each explicitly identified target Git root, match profile \`scopes\` by directory containment (not text prefix). Prefer the deepest matching scope. Equally specific profiles must agree on \`enabled\`, \`main\`, and ordered \`fallbackNames\`; otherwise report the conflict and do not select a fallback. An invalid record can be excluded only when its verified workspace identity and complete valid scope list establish that it cannot apply. Unknown or overlapping invalid configuration is a reported limitation, never a reason to guess. Do not use saved labels or the starting directory to invent the task target.
- If the selected profile has \`enabled: false\`, do not apply Navigator routing for that scope. This does not cancel independent user or repository instructions. If enabled, read its \`main\` file first when nonempty; report a missing/unreadable main file and use available project guidance. Shared rules apply only to matching scopes; reading their repository does not add it to the task scope.
- Then walk ancestor directories through the target Git root and down to the specific target files. In each directory read the first nonempty file in this order: \`AGENTS.override.md\`, \`AGENTS.md\`, then the profile's ordered \`fallbackNames\`. Follow the main file's own routing rules and apply each project file only within its scope. Discover nested files by their target paths, without scanning unrelated repositories.
- Consult this routing on task/focus changes and when working in a new subdirectory. Reuse unchanged instructions already read. Never claim discovered files have been read until you have read them. Routing changes neither cwd nor permissions. Do not remove or rewrite user-authored instructions as part of fallback.
`;
  return prepareHelper(home, begin, block, fallback);
}

// Publish complete files, replacing the resolved instructions target last so links survive.
function publish(filename: string, bytes: Buffer, check?: () => void) {
  if (fs.existsSync(filename)) {
    if (fs.readFileSync(filename).equals(bytes)) { return; }
    fs.accessSync(filename, fs.constants.W_OK);
  }
  const temporary = filename + '.' + randomUUID() + '.pending';
  const mode = fs.existsSync(filename) ? fs.statSync(filename).mode & 0o777 : 0o600;
  const fd = fs.openSync(temporary, 'wx', mode);
  try {
    try { fs.writeFileSync(fd, bytes); } finally { fs.closeSync(fd); }
    check?.();
    fs.renameSync(temporary, filename);
  } finally {
    if (fs.existsSync(temporary)) { fs.unlinkSync(temporary); }
  }
}

export function installAgentHelper(plan: ReturnType<typeof prepareAgentHelper>) {
  const { destination, instructions, helper, before, after, sources } = plan;
  checkSnapshot(plan);
  fs.mkdirSync(destination, { recursive: true });
  // One writer per Codex home, including other extension hosts. SQLite releases
  // the lock if setup crashes. No user instructions are stored in the database.
  const lock = new DatabaseSync(path.join(destination, 'setup.sqlite'));
  try {
    try { lock.exec('BEGIN IMMEDIATE'); }
    catch (error) {
      if ((error as { errcode?: number }).errcode !== 5) throw error;
      throw Error('Navigator setup is running in another window. Refresh setup and try again.');
    }
    checkSnapshot(plan);
    if (before !== after && before) {
      const backup = path.join(destination, path.basename(instructions) + '.before-setup');
      if (!fs.existsSync(backup)) { fs.writeFileSync(backup, before, { flag: 'wx', mode: 0o600 }); }
    }
    const verify = ({ name, bytes }: typeof sources[number]) => {
      if (!fs.readFileSync(path.join(destination, name)).equals(bytes)) {
        throw Error('Helper changed during setup. Refresh setup and try again.');
      }
    };
    for (const source of sources) {
      publish(path.join(destination, source.name), source.bytes);
      verify(source);
    }
    if (before !== after) {
      const bytes = Buffer.from(after);
      publish(plan.target, bytes, () => checkSnapshot(plan));
      // Emptying an override can switch the effective file back to AGENTS.md.
      if (!fs.readFileSync(instructions).equals(bytes) || (plan.exists && fs.realpathSync(instructions) !== plan.target)
          || (after.trim() && effectiveInstructions(plan.home) !== instructions)) {
        throw Error('Global instructions changed during setup. Refresh setup before continuing.');
      }
    } else { checkSnapshot(plan); }
    // Other editors can change an earlier dependency while we publish guidance.
    sources.forEach(verify);
    return { helper, instructions, changed: before !== after };
  } finally { lock.close(); }
}

// Each feature owns its own guidance.
export function prepareLabelHelper(home = codexHome(), enabled = true) {
  home = path.resolve(home);
  const destination = path.join(home, 'codex-navigator');
  const helper = path.join(destination, 'report-scope.js');
  const block = enabled ? `${labelsBegin}
## Codex Navigator automatic labels

Local VS Code chats, main agent only. Never override CODEX_THREAD_ID.

- Skip reports for read-only tasks, metadata restrictions, or missing identity or helper. Check applicable rules first.
- When repository focus changes or becomes clear, run ${markdownCode(`node ${shellArgument(helper)} "<primary Git root>" "<optional related Git root>"`)}. Report task roots only, primary first. Reading shared rules does not add their repository.
- Include explicit discussion and acknowledgement-only switches. Ignore incidental mentions and unrelated tabs. Use \`--clear\` for non-repository topics.
- Respect fixed labels. Report each switch once, including a return to a previous repository. Avoid retries. After resuming, report once if uncertain. Reports only change chat metadata.
${labelsEnd}
` : '';
  return prepareHelper(home, labelsBegin, block);
}

// Coordination is independent of labels, live hooks, and instruction routing.
export function prepareReservationHelper(home = codexHome(), enabled = true) {
  home = path.resolve(home);
  const command = 'node ' + shellArgument(path.join(home, 'codex-navigator', 'work-reservation.js'));
  const block = enabled ? `${reserveBegin}
## Codex Navigator folder reservations

Local VS Code chats, main agent only. Never override CODEX_THREAD_ID.

- Skip read-only tasks. Run these commands from the exact target checkout root. After reading instructions, before the first write per checkout per turn, run ${markdownCode(command + ' reserve "<exact Git root>"')}. Keep the returned token for this turn.
- Proceed only on reserved. On resume or before Git writes, run ${markdownCode(command + ' check "<exact Git root>" "<token>"')} and require verified. Verify the checkout, branch, permissions, and pending changes separately. Use explicit paths. A reservation never grants permission or moves a chat.
- On a conflict, missing helper, or uncertain result, stop before editing and report it. Use Navigator Work folders to review or prepare a separate folder for a new chat.
- After all writers stop, before ending the turn, run ${markdownCode(command + ' release "<exact Git root>" "<token>"')} for each owned reservation. Report failed releases. Never release another chat's reservation.
${reserveEnd}
` : '';
  return prepareHelper(home, reserveBegin, block);
}

export function labelHelperStatus(home = codexHome()) {
  return helperStatus(prepareLabelHelper(home));
}

export function reservationHelperStatus(home = codexHome()) {
  return helperStatus(prepareReservationHelper(home));
}

function helperStatus(plan: ReturnType<typeof prepareAgentHelper>) {
  const present = plan.present;
  const installed = present && plan.before === plan.after && plan.sources.every(source => {
    try { return fs.readFileSync(path.join(plan.destination, source.name)).equals(source.bytes); } catch { return false; }
  });
  return { installed, present, instructions: plan.instructions };
}
