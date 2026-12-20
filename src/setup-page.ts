import * as vscode from 'vscode';
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';
import * as path from 'node:path';
import { checkSnapshot, prepareAgentHelper, prepareLabelHelper, installAgentHelper, labelHelperStatus,
  prepareReservationHelper, reservationHelperStatus } from './agent-helper';
import { configureActivityHooks } from './chat-activity';
import { hookSetupStatus, openHookReview } from './hook-setup';
import { codexHome } from './scope-store';
import { routingChoices, saveRoutingChoices } from './routing-setup';
import { routingStatus } from './routing-status';
import { containsPath } from './routing-config';

let currentPanel: vscode.WebviewPanel | undefined;

export async function openSetupPage(context: vscode.ExtensionContext): Promise<vscode.WebviewPanel> {
  if (currentPanel) { currentPanel.reveal(); return currentPanel; }
  const media = vscode.Uri.joinPath(context.extensionUri, 'media');
  const panel = vscode.window.createWebviewPanel('codexNavigator.setup', 'Set Up Codex Navigator', vscode.ViewColumn.Active,
    { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [media] });
  currentPanel = panel;
  const home = codexHome();
  const nonce = randomBytes(24).toString('hex');
  const asset = (name: string) => panel.webview.asWebviewUri(vscode.Uri.joinPath(media, name)).toString();
  panel.webview.html = readFileSync(path.join(context.extensionPath, 'media', 'setup.html'), 'utf8')
    .replaceAll('{{csp}}', panel.webview.cspSource).replaceAll('{{nonce}}', nonce)
    .replace('{{style}}', asset('setup.css')).replace('{{script}}', asset('setup.js'));
  let disposed = false, busy = false, revision = 0;
  let choices = routingChoices();
  let plan: ReturnType<typeof prepareAgentHelper> | undefined;
  let activity: Awaited<ReturnType<typeof hookSetupStatus>> | undefined;
  let checking: Promise<boolean> | undefined;
  let checkUntil = Date.now() + 120000;
  const trustedLocal = () => !vscode.env.remoteName && vscode.workspace.isTrusted && !!vscode.workspace.workspaceFolders?.length;
  const suggestions = () => vscode.workspace.getConfiguration('codexNavigator').get('parallelSuggestions', false);
  async function refreshActivity(): Promise<boolean> {
    if (disposed) return false;
    if (checking) return checking;
    checking = (async () => {
      try {
        activity = await hookSetupStatus(context, home);
        send({ type: 'activity', activity });
        return true;
      }
      catch (error) { send({ type: 'error', text: error instanceof Error ? error.message : String(error) }); return false; }
    })();
    try { return await checking; } finally { checking = undefined; }
  }
  const subscriptions: vscode.Disposable[] = [];
  const send = (message: unknown) => { if (!disposed) { void panel.webview.postMessage(message); } };
  function labelsStatus() {
    const enabled = vscode.workspace.getConfiguration('codexNavigator').get('agentRepositoryLabels', false);
    try { return { ...labelHelperStatus(home), enabled }; }
    catch (error) { return { installed: false, enabled, error: String(error) }; }
  }
  function reservationStatus() {
    try { return reservationHelperStatus(home); }
    catch (error) { return { installed: false, present: false, error: String(error) }; }
  }
  const git = vscode.extensions.getExtension('vscode.git')?.exports?.getAPI(1);
  function repositories() {
    const folders = vscode.workspace.workspaceFolders ?? [];
    const aliases = vscode.workspace.getConfiguration('codexNavigator').get<Record<string, string>>('repositoryAliases', {});
    return (git?.repositories ?? []).filter((repo: any) => repo.rootUri.scheme === 'file'
      && folders.some(folder => folder.uri.scheme === 'file' && containsPath(folder.uri.fsPath, repo.rootUri.fsPath)))
      .slice(0, 500).map((repo: any) => ({ path: repo.rootUri.fsPath,
        name: aliases[repo.rootUri.fsPath] || folders.find(folder => folder.uri.toString() === repo.rootUri.toString())?.name || path.basename(repo.rootUri.fsPath) }));
  }
  async function setLabels(enable: boolean) {
    const config = vscode.workspace.getConfiguration('codexNavigator');
    // Turning reports off must work even when editing the file is unsafe.
    if (!enable) { await config.update('agentRepositoryLabels', false, vscode.ConfigurationTarget.Global); }
    let labels;
    try {
      if (!plan) { throw new Error('Check your global instructions and refresh setup before editing guidance.'); }
      labels = prepareLabelHelper(home, enable);
      checkSnapshot(plan, labels);
      installAgentHelper(labels);
    } catch (error) {
      send({ type: 'labels', labels: labelsStatus() });
      if (enable) { throw error; }
      throw new Error('Reports are off. Could not remove reporting guidance. ' + String(error));
    }
    // Preserve routing drafts and their settings revision.
    try { plan = prepareAgentHelper(home); } catch { plan = undefined; }
    if (enable) { await config.update('agentRepositoryLabels', true, vscode.ConfigurationTarget.Global); }
    const status = labelsStatus();
    if (!plan || plan.instructions !== labels.instructions) {
      // Clearing an override can expose another file. Never edit both in one action.
      await refresh(false);
    } else {
      send({ type: 'labels', labels: status });
    }
    if ('error' in status) { throw new Error(status.error); }
    if (!enable && status.present) {
      return 'Reports are off, but reporting guidance remains in ' + status.instructions
        + '. Choose Remove Reporting Guidance to remove that block.';
    }
    return enable ? 'Automatic labels enabled. Start a new Codex chat to load the reporting guidance. Project instruction routing is unchanged.'
      : 'Automatic agent reports are off. Existing labels are kept. Start a new chat to stop loading the reporting guidance.';
  }
  function review() {
    if (disposed || !trustedLocal()) return;
    checkUntil = Date.now() + 120000;
    openHookReview(home);
  }
  async function refresh(replaceChoices = true) {
    // Preserve the draft's settings baseline when only the effective file changes.
    if (replaceChoices) { choices = routingChoices(); }
    let routingError = '';
    try { plan = prepareAgentHelper(); } catch (error) { plan = undefined; routingError = String(error); }
    const workspace = vscode.workspace.workspaceFile?.scheme === 'file' ? vscode.workspace.workspaceFile.fsPath
      : vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
    const scopes = choices.scopes.length ? choices.scopes : (vscode.workspace.workspaceFolders ?? []).filter(folder => folder.uri.scheme === 'file').map(folder => folder.uri.fsPath);
    const routing = await routingStatus(plan, choices, workspace, scopes, repositories().map((repo: { path: string }) => repo.path));
    await refreshActivity();
    const accounts = await vscode.commands.executeCommand('codexNavigator.accountStatus');
    send({ type: 'state', accounts, routing, suggestions: suggestions(), reservations: reservationStatus(), labels: labelsStatus(), replaceChoices, revision: ++revision, choices, activity, globalFile: plan?.instructions ?? '', routingError,
      repositories: repositories() });
    if (JSON.stringify(routingChoices()) !== JSON.stringify(choices)) { send({ type: 'stale' }); }
    return routing;
  }
  const listChanged = () => send({ type: 'repositories', repositories: repositories() });
  subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(listChanged),
    vscode.workspace.onDidChangeConfiguration(event => {
      if (['instructionRouting', 'mainInstructionsFile', 'instructionScope', 'instructionFallbackNames'].some(key => event.affectsConfiguration('codexNavigator.' + key))) { send({ type: 'stale' }); }
      if (event.affectsConfiguration('codexNavigator.agentRepositoryLabels')) { send({ type: 'labels', labels: labelsStatus() }); }
      if (event.affectsConfiguration('codexNavigator.parallelSuggestions')) send({ type: 'suggestions', enabled: suggestions() });
    }));
  // Only watch for approval during a visible setup attempt. Check Status can restart the watch.
  const poll = setInterval(() => {
    if (panel.visible && !busy && trustedLocal() && Date.now() < checkUntil && activity?.enabled
        && activity.installed && activity.nodeAvailable && activity.trusted !== true) void refreshActivity();
  }, 5000);
  subscriptions.push({ dispose() { clearInterval(poll); } });
  if (git) { subscriptions.push(git.onDidOpenRepository(listChanged), git.onDidCloseRepository(listChanged)); }
  subscriptions.push(panel.webview.onDidReceiveMessage(async message => {
    if (!message || typeof message !== 'object' || typeof message.type !== 'string' || busy || disposed) { return; }
    const allowed = ['enableAccounts', 'disableAccounts', 'forgetAccounts', 'manageAccounts', 'ready', 'refresh', 'browseMain', 'browseScope', 'saveRouting', 'disableRouting', 'enableAutomaticLabels', 'disableAutomaticLabels', 'installHooks', 'installDesktop', 'enableRecommended', 'repairHooks', 'enableSuggestions', 'disableSuggestions', 'enableReservations', 'disableReservations', 'disableHooks', 'verifyHooks', 'reviewHooks', 'showNavigator', 'arrangeNavigator', 'reload', 'focusSettings', 'downloadNode', 'done'];
    if (!allowed.includes(message.type)) { return; }
    if (message.type === 'done') { panel.dispose(); return; }
    if (!trustedLocal()) {
      send({ type: 'error', text: 'Open a trusted local workspace to continue.' }); return;
    }
    busy = true;
    send({ type: 'busy', busy: true });
    try {
      if (['enableAccounts', 'disableAccounts', 'forgetAccounts', 'manageAccounts'].includes(message.type)) {
        await vscode.commands.executeCommand('codexNavigator.' + message.type);
        send({ type: 'accounts', accounts: await vscode.commands.executeCommand('codexNavigator.accountStatus') });
      }
      else if (message.type === 'ready' || message.type === 'refresh') { await refresh(); }
      else if (message.type === 'downloadNode') {
        if (!await vscode.env.openExternal(vscode.Uri.parse('https://nodejs.org/en/download'))) {
          throw new Error('Could not open the browser. Visit https://nodejs.org/en/download to install Node.js LTS.');
        }
      }
      else if (message.type === 'browseMain' || message.type === 'browseScope') {
        const file = message.type === 'browseMain';
        const selected = await vscode.window.showOpenDialog({ title: file ? 'Choose shared instructions' : 'Choose project folder',
          openLabel: file ? 'Use This File' : 'Use This Folder', canSelectFiles: file, canSelectFolders: !file, canSelectMany: false,
          ...(file ? { filters: { 'Rules files': ['md', 'txt'] } } : {}) });
        if (!disposed && selected?.[0]?.scheme === 'file') { send({ type: file ? 'main' : 'scope', path: selected[0].fsPath }); }
      } else if (message.type === 'reload') { await vscode.commands.executeCommand('workbench.action.reloadWindow'); }
      else if (message.type === 'focusSettings') { await vscode.commands.executeCommand('workbench.action.openSettings', 'codexNavigator.detectChatFocus'); }
      else if (message.type === 'arrangeNavigator') {
        await vscode.commands.executeCommand('codexNavigator.chats.focus');
        send({ type: 'notice', text: 'Drag the Navigator heading above the Codex heading. Release when the insertion indicator appears above Codex, then resize the divider. VS Code remembers your arrangement.' });
      }
      else if (message.type === 'showNavigator') { await vscode.commands.executeCommand('codexNavigator.chats.focus'); }
      else if (message.type === 'reviewHooks') {
        if (await refreshActivity() && activity?.enabled && activity.installed && activity.trusted !== true) review();
      }
      else if (message.type === 'verifyHooks') {
        checkUntil = Date.now() + 120000;
        if (await refreshActivity() && activity?.trusted === true) send({ type: 'notice', text: activity.nextStep });
      }
      else if (message.type === 'enableSuggestions' || message.type === 'disableSuggestions') {
        await vscode.workspace.getConfiguration('codexNavigator').update('parallelSuggestions',
          message.type === 'enableSuggestions', vscode.ConfigurationTarget.Global);
        send({ type: 'suggestions', enabled: suggestions() });
      }
      else if (message.type === 'enableReservations' || message.type === 'disableReservations') {
        const enable = message.type === 'enableReservations';
        if (enable) {
          try {
            await promisify(execFile)('node', ['-e', 'require("node:sqlite").DatabaseSync || process.exit(1)'],
              { windowsHide: true, timeout: 3000, maxBuffer: 4096 });
          } catch { throw Error('Folder reservations require Node.js with built-in SQLite. Check Node.js on PATH.'); }
        }
        if (disposed || !trustedLocal()) return;
        if (!plan || revision !== message.revision) throw Error('Refresh setup before changing folder reservations.');
        const next = prepareReservationHelper(home, enable);
        checkSnapshot(plan, next);
        installAgentHelper(next);
        await refresh(false);
        const status = reservationHelperStatus(home);
        if (enable && !status.installed) throw Error('Check folder reservation guidance and repair setup.');
        send({ type: 'notice', text: enable ? 'Start a new chat to use folder reservations.'
          : status.present ? 'Another global file still contains reservation guidance. Review it before removing it.'
          : 'Reservation guidance removed. Existing reservations remain in Work folders.' });
      }
      else if (message.type === 'enableAutomaticLabels' || message.type === 'disableAutomaticLabels') {
        const enable = message.type === 'enableAutomaticLabels';
        send({ type: 'notice', text: await setLabels(enable) });
      }
      else if (['installHooks', 'installDesktop', 'enableRecommended', 'repairHooks', 'disableHooks'].includes(message.type)) {
        if (checking) await checking;
        const enable = message.type !== 'disableHooks';
        if (enable && (!await refreshActivity() || !activity?.nodeAvailable)) return;
        if (disposed || !trustedLocal()) return;
        const install = enable && (!activity?.installed || message.type === 'repairHooks');
        if (install || !enable) await configureActivityHooks(context.extensionPath, home, enable);
        await context.globalState.update('activityHooks.enabled', enable);
        if (install) await context.globalState.update('activityHooks.installedAt', Date.now());
        checkUntil = Date.now() + 120000;
        if (!await refreshActivity() || disposed || !trustedLocal()) return;
        if (!enable) {
          send({ type: 'notice', text: 'Navigator hooks removed. Reload to refresh running Codex sessions.' });
          return;
        }
        if (!activity?.installed) throw new Error('Could not verify the installed hooks. Check the details under Live activity.');
        if (message.type === 'enableRecommended') {
          const labels = labelsStatus();
          if (!labels.enabled || !labels.installed) {
            try { await setLabels(true); }
            catch (error) { send({ type: 'error', text: 'Hooks installed. Automatic labels need attention. ' + String(error) }); }
          }
        }
        if (message.type !== 'installDesktop' && activity.trusted !== true) review();
      }
      else {
        if (message.revision !== revision || JSON.stringify(routingChoices()) !== JSON.stringify(choices)) {
          throw new Error('Settings changed. Refresh this page before applying your choices.');
        }
        if (message.type === 'saveRouting') {
          if (!plan) { throw new Error('Your global instructions need attention. Refresh to check them again.'); }
          await saveRoutingChoices(message.choices, choices, plan);
          await vscode.commands.executeCommand('codexNavigator.refreshInstructionRouting');
        } else if (message.type === 'disableRouting') {
          await vscode.workspace.getConfiguration('codexNavigator').update('instructionRouting', false, vscode.ConfigurationTarget.Workspace);
          await vscode.commands.executeCommand('codexNavigator.refreshInstructionRouting');
        }
        const routing = await refresh(message.type === 'saveRouting' || message.type === 'disableRouting');
        if (message.type === 'saveRouting' && routing?.label !== 'Ready') {
          send({ type: 'error', text: `Settings saved. Routing needs attention. ${routing?.detail ?? ''}`.trim() });
        } else { send({ type: 'notice', text: message.type === 'saveRouting' ? 'Project instructions are ready. Start a new Codex chat to use them.'
          : message.type === 'disableRouting' ? 'Routing is off for this workspace. Your other Codex instructions still apply.'
          : '' }); }
      }
    } catch (error) {
      send({ type: 'error', text: error instanceof Error ? error.message : String(error) }); }
    finally { busy = false; send({ type: 'busy', busy: false }); }
  }));
  panel.onDidDispose(() => { disposed = true; currentPanel = undefined; subscriptions.forEach(item => item.dispose()); });
  context.subscriptions.push(panel);
  return panel;
}
