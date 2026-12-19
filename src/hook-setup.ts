import * as vscode from 'vscode';
import * as path from 'node:path';
import { open, readFile, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { ChatGoals } from './chat-goals';
import { HookReadiness } from './hook-admission';
import { activityCommand, codexBinary, codexRuntimeIssue, sameFilePath } from './platform';

export const hookEvents = ['UserPromptSubmit', 'Stop', 'Interrupt', 'SessionEnd'];
export { activityCommand } from './platform';

export async function nodeRuntimeIssue(): Promise<string> {
  return new Promise(resolve => execFile('node', ['--version'], { windowsHide: true, timeout: 3000, maxBuffer: 1024 }, (error, stdout) => {
    if (!error && /^v\d+\.\d+\.\d+\s*$/.test(stdout)) { resolve(''); return; }
    const reason = error?.code === 'ENOENT' ? 'Node.js was not found on VS Code\'s PATH.'
      : error?.code === 'EACCES' || error?.code === 'EPERM' ? 'VS Code does not have permission to run Node.js.'
      : error?.killed ? 'Node.js did not respond within three seconds.'
      : 'Node.js could not be verified by VS Code.';
    resolve(reason + ' Check your Node.js installation and PATH, fully quit and reopen VS Code, then check setup again.');
  }));
}

export function parseHookTrust(value: any, home: string, cwds: string[]) {
  if (!Array.isArray(value?.data) || !value.data.length || value.data.length > 100) return undefined;
  const expected = hookEvents.map(event => event[0].toLowerCase() + event.slice(1));
  const perWorkspace = [];
  for (const cwd of cwds) {
    const entry = value.data.find((item: any) => typeof item?.cwd === 'string' && sameFilePath(item.cwd, cwd));
    if (!entry || !Array.isArray(entry.hooks) || !Array.isArray(entry.errors) || entry.errors.length || !Array.isArray(entry.warnings)) return undefined;
    perWorkspace.push(expected.every(event => entry.hooks.some((hook: any) => hook?.eventName === event
      && hook.handlerType === 'command' && hook.command === activityCommand(home)
      && typeof hook.sourcePath === 'string' && sameFilePath(hook.sourcePath, path.join(home, 'hooks.json'))
      && hook.enabled === true && ['trusted', 'managed'].includes(hook.trustStatus))));
  }
  return perWorkspace.length ? perWorkspace.every(Boolean) : undefined;
}

export async function lastHookEvent(home: string, since: number): Promise<string | undefined> {
  try {
    const file = await open(path.join(home, 'codex-navigator', 'activity-diagnostics.jsonl'), 'r');
    try {
      const size = (await file.stat()).size, start = Math.max(0, size - 65536), buffer = Buffer.alloc(size - start);
      await file.read(buffer, 0, buffer.length, start);
      let text = buffer.toString('utf8'); if (start) text = text.slice(text.indexOf('\n') + 1);
      for (const line of text.split('\n').reverse()) {
        let record;
        try { record = JSON.parse(line); } catch { continue; /* Ignore partial diagnostics. */ }
        const time = Date.parse(record?.time);
        if (!Number.isFinite(time) || time < since || time > Date.now() + 5000) continue;
        if (record.outcome === 'write-failed') throw new Error('The activity collector could not save its latest event. Check the diagnostics in setup, then send a new Codex message.');
        if (record.outcome === 'recorded' && hookEvents.includes(record.event)) return record.time;
      }
    } finally { await file.close(); }
  } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
}

type HookStatus = Awaited<ReturnType<typeof readHookSetupStatus>>;
const statusCache = new WeakMap<vscode.ExtensionContext, { key: string; until: number; last?: HookReadiness; pending: Promise<HookStatus> }>();

// Share setup's latest result with the sidebar; bound background runtime checks.
export function hookSetupStatus(context: vscode.ExtensionContext, home: string, cached = false): Promise<HookStatus> {
  const key = JSON.stringify([home, context.globalState.get('activityHooks.enabled', false),
    context.globalState.get('activityHooks.installedAt', 0), vscode.workspace.workspaceFolders?.map(folder => folder.uri.fsPath)]);
  const previous = statusCache.get(context);
  if (cached && previous?.key === key && previous.until > Date.now()) return previous.pending;
  const entry = { key, until: Date.now() + 15000, pending: readHookSetupStatus(context, home),
    last: previous?.key === key ? previous.last : undefined };
  statusCache.set(context, entry);
  void entry.pending.then(status => {
    entry.last = hookReadiness(status);
    if (entry.last.ready) entry.until = Date.now() + 60000;
  }, () => { entry.last = { ready: false, transient: true, message: '' }; });
  return entry.pending;
}

// Browsing saved chats must never wait for an app-server check.
export function sidebarHookStatus(context: vscode.ExtensionContext, home: string): HookReadiness {
  if (context.globalState.get('activityHooks.enabled', false)) {
    void hookSetupStatus(context, home, true);
    const last = statusCache.get(context)?.last;
    if (last) return last;
  }
  return { ready: false, message: '' };
}

export function hookReadiness(status: HookStatus): HookReadiness {
  return { ready: status.enabled && status.installed && status.nodeAvailable && status.trusted === true && !status.detail,
    message: status.nextStep, transient: status.enabled && (!!status.detail || !status.nodeAvailable || status.installed && status.trusted === undefined) };
}

async function readHookSetupStatus(context: vscode.ExtensionContext, home: string) {
  const enabled = context.globalState.get('activityHooks.enabled', false);
  const cwds = (vscode.workspace.workspaceFolders ?? []).filter(folder => folder.uri.scheme === 'file').map(folder => folder.uri.fsPath);
  const installedAt = context.globalState.get<number>('activityHooks.installedAt', 0);
  let since = Number.isFinite(installedAt) && installedAt > 0 ? installedAt : 0;
  let installed = false, collectorOutdated = false, detail = '';
  try {
    const raw = await readFile(path.join(home, 'hooks.json'), 'utf8');
    if (raw.length > 1024 * 1024) throw new Error('hooks.json is too large to inspect.');
    const config = JSON.parse(raw);
    const command = activityCommand(home);
    installed = hookEvents.every(event => Array.isArray(config?.hooks?.[event]) && config.hooks[event].some((group: any) =>
      !group.matcher && Array.isArray(group.hooks) && group.hooks.some((hook: any) => hook?.type === 'command' && hook.command === command && hook.timeout === 1 && !hook.async)));
    if (installed) {
      const helper = path.join(home, 'codex-navigator', 'chat-activity.cjs');
      collectorOutdated = !(await readFile(helper)).equals(await readFile(path.join(context.extensionPath, 'tools', 'chat-activity.cjs')));
      installed = !collectorOutdated;
      // A lost memento must not move the event cutoff forward on every check.
      if (!since) since = Math.max((await stat(helper)).mtimeMs, (await stat(path.join(home, 'hooks.json'))).mtimeMs);
    }
  } catch (error) {
    installed = false;
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') detail = error instanceof Error ? error.message : String(error);
  }
  const nodeIssue = await nodeRuntimeIssue();
  const nodeAvailable = !nodeIssue;
  let trusted: boolean | undefined;
  let warnings: unknown[] = [];
  const codex = vscode.extensions.getExtension('openai.chatgpt');
  const binary = codexBinary(codex?.extensionPath);
  if (!detail) detail = codex ? codexRuntimeIssue(binary) : 'Install and enable the Codex extension first.';
  if (installed && !detail && cwds.length) {
    const reader = new ChatGoals(binary, home, message => { detail ||= message; });
    try {
      trusted = true;
      for (let offset = 0; offset < cwds.length; offset += 100) {
        const batch = cwds.slice(offset, offset + 100);
        const response = await reader.readHooks(batch) as { data?: { warnings?: unknown[] }[] } | undefined;
        const status = parseHookTrust(response, home, batch);
        if (status === undefined) {
          trusted = undefined;
          detail ||= 'Codex returned incomplete hook status. Check Status again. If this persists, review hooks in Codex.';
          break;
        }
        if (!status) trusted = false;
        if (Array.isArray(response?.data)) warnings.push(...response.data.flatMap(entry => Array.isArray(entry?.warnings) ? entry.warnings : []).slice(0, 100 - warnings.length));
      }
    } finally { reader.dispose(); }
  }
  let observed: string | undefined, deliveryDetail = '';
  if (installed && enabled) {
    try { observed = await lastHookEvent(home, since); }
    catch (error) { deliveryDetail = error instanceof Error ? error.message : String(error); }
  }
  const nextStep = !nodeAvailable ? nodeIssue : detail ? detail
    : collectorOutdated ? 'Update the Navigator activity collector in setup, then check hook approval in Codex.'
    : !installed || !enabled ? 'Open setup to enable or repair live activity.'
    : trusted === false ? 'Review the four Navigator hooks in Codex using /hooks.'
    : trusted === undefined ? 'Trust could not be verified. Check Navigator hooks in /hooks.'
    : deliveryDetail ? 'Navigator is ready. Activity needs attention: ' + deliveryDetail
    : observed ? 'Hook delivery is verified. No further setup is needed.'
    : 'Navigator is ready. Activity indicators will update when a Codex chat runs. You can optionally reload and send a message to check delivery.';
  return { enabled, installed, collectorOutdated, nodeAvailable, trusted, observed, home, detail, deliveryDetail, warnings, nextStep, checkedAt: Date.now(),
    label: !nodeAvailable ? 'Node.js unavailable' : detail ? 'Needs attention' : !installed || !enabled ? 'Not installed' : trusted === false ? 'Review needed' : trusted === undefined ? 'Trust not verified' : deliveryDetail ? 'Activity needs attention' : observed ? 'Event received' : 'Ready' };
}

let review: { home: string; terminal: vscode.Terminal } | undefined;

export function openHookReview(home: string): void {
  if (review?.home === home && vscode.window.terminals.includes(review.terminal) && !review.terminal.exitStatus) {
    review.terminal.show();
    return;
  }
  const codex = vscode.extensions.getExtension('openai.chatgpt');
  if (!codex) throw new Error('Install and enable the Codex extension first.');
  const binary = codexBinary(codex.extensionPath);
  const issue = codexRuntimeIssue(binary);
  if (issue) throw new Error(issue);
  // The extension bundles the runtime, not the standalone CLI package needed by the daemon.
  const terminal = vscode.window.createTerminal({ name: 'Codex hook review', shellPath: binary, shellArgs: ['--no-daemon'],
    cwd: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath, env: { CODEX_HOME: home } });
  review = { home, terminal };
  terminal.show();
}
