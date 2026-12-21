import * as vscode from 'vscode';
import * as path from 'node:path';
import { lstat, readFile, realpath } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { openSidebarChat, SidebarChat } from './chat-sidebar';
import { ChatProfiles, type NoteUpload } from './chat-profiles';
import { checkedDashboardPath, checkoutIdentity, readDiskFolder, readFileHistory,
  diskStats, DiskStats, folderKey, gitRead, Overview, readOverview, repositoryIdentity, workFolders } from './dashboard-data';
import { clearReservation, reservations, reviewReservations } from './work-reservation';
import { localChanges, captureChanges, applyChanges } from './worktree-copy';
import { readProfiles, selectProfile } from './routing-config';
import { instructionPaths, readRoutingSnapshots } from './routing';

export interface DashboardRepo {
  rootUri: vscode.Uri;
  state?: {
    worktrees?: { path: string; main?: boolean }[];
    onDidChange?: vscode.Event<void>;
  };
  createWorktree?(options: { path: string; branch: string; commitish: string; noTrack: boolean }): Promise<string>;
}
type Group = { id: string; name: string; root: string; roots: string[]; recent: number; pinned: boolean };
type NoteDraft = { id: string; key: string; edit: number; revision: number; notes: string[];
  images?: string[][]; uploads?: NoteUpload[] };
type NoteResult = Omit<NoteDraft, 'notes' | 'images' | 'uploads'> & { type: 'saved'; saved: boolean; retryable: boolean };
type FolderSnapshot = Awaited<ReturnType<typeof workFolders>>;

// Store only the user-adjusted fractions. Absent dimensions retain responsive defaults.
function dashboardLayout(value: unknown) {
  const sizes: Partial<Record<'todo' | 'history' | 'activity', number>> = {};
  if (value && typeof value === 'object') {
    for (const name of ['todo', 'history', 'activity'] as const) {
      const size = (value as Record<string, unknown>)[name];
      if (typeof size === 'number' && size > 0 && size < 1) sizes[name] = size;
    }
  }
  return sizes;
}

async function routingProfiles(home: string, roots: string[]) {
  const live = [];
  for await (const entry of readRoutingSnapshots(home)) if (entry.profile) live.push(entry.profile);
  return { live, saved: await readProfiles(home, roots, live) };
}

async function routingFor(home: string, root: string, profiles = routingProfiles(home, [root])) {
  try {
    const { live, saved } = await profiles;
    const profile = selectProfile(root, saved, live);
    if (!profile?.enabled) return profile ? 'Routing disabled' : 'Outside routing scope';
    const paths = await instructionPaths(profile.main, [root], [], profile.fallbackNames);
    return paths.length ? 'Instructions found' : 'No instructions found';
  } catch { return 'Check instruction settings'; }
}

export class Dashboard {
  private panel?: vscode.WebviewPanel;
  private selected = '';
  private groups: Group[] = [];
  private current?: FolderSnapshot;
  private refreshController?: AbortController;
  private scan?: AbortController;
  private readonly detailJobs = new Map<string, AbortController>();
  private watched?: vscode.Disposable;
  private timer?: NodeJS.Timeout;
  private debounce?: NodeJS.Timeout;
  private overview?: { key: string; head: string; data: Overview; sent?: boolean };
  private draft?: NoteDraft;
  private saveTimer?: NodeJS.Timeout;
  private lastSave?: NoteResult;
  private creating = false;
  private lastActivity = '';
  private lastCheck = 0;

  constructor(private context: vscode.ExtensionContext, private home: string, private profiles: ChatProfiles,
    private repositories: () => readonly DashboardRepo[], private label: (root: string) => string,
    private chats: () => readonly SidebarChat[], private refreshChats: () => void) {}

  async show() {
    if (vscode.env.remoteName || !vscode.workspace.isTrusted) throw Error('Open a trusted local workspace for the dashboard.');
    if (this.panel) { this.panel.reveal(); this.refresh(); return; }
    const media = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    const html = await readFile(path.join(media.fsPath, 'dashboard.html'), 'utf8');
    if (this.panel) return;
    const panel = this.panel = vscode.window.createWebviewPanel('codexNavigator.dashboard', 'Navigator',
      vscode.ViewColumn.Active, { enableScripts: true, localResourceRoots: [media], retainContextWhenHidden: true });
    const view = panel.webview;
    panel.iconPath = vscode.Uri.joinPath(media, 'dashboard-star.svg');
    panel.onDidDispose(() => {
      this.panel = undefined;
      this.flushNotes();
      this.lastSave = undefined;
      this.current = undefined;
      this.overview = undefined;
      this.stop();
    });
    panel.onDidChangeViewState(() => { if (panel.visible) this.start(); else this.stop(); });
    view.onDidReceiveMessage(message => {
      if (panel === this.panel && (panel.visible || message?.type === 'notes' || message?.type === 'layout') && vscode.workspace.isTrusted) {
        void this.receive(message).catch(error => this.failure(error));
      }
    });
    const resource = (file: string) => view.asWebviewUri(vscode.Uri.joinPath(media, file)).toString();
    // View-state events can deliver repository data before the webview sends ready.
    // Only the fixed keys and validated numeric fractions may enter the HTML.
    const sizes = dashboardLayout(this.context.workspaceState.get('dashboard.layout'));
    view.html = html.replaceAll('{{nonce}}', randomBytes(20).toString('hex')).replaceAll('{{source}}', view.cspSource)
      .replace('{{sizes}}', JSON.stringify(sizes))
      .replace('{{css}}', resource('dashboard.css')).replace('{{js}}', resource('dashboard.js'))
      .replace('{{images}}', resource('dashboard-images.js'))
      .replace('{{fileModel}}', resource('dashboard-file-model.js'))
      .replace('{{views}}', resource('dashboard-file-views.js'))
      .replace('{{explore}}', resource('dashboard-explore.js'))
      .replace('{{viewsCss}}', resource('dashboard-file-views.css'))
      .replace('{{layout}}', resource('dashboard-layout.js')).replace('{{files}}', resource('dashboard-files.js'));
  }

  private send(message: object) { void this.panel?.webview.postMessage(message); }
  private failure(error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') return;
    this.send({ type: 'problem', text: 'Could not refresh this repository. Check its folder and Git status, then retry.' });
  }
  private start() {
    if (this.lastSave) this.send(this.lastSave);
    this.refreshChats();
    this.refresh();
    if (!this.timer) this.timer = setInterval(() => {
      if (!this.panel?.visible) return;
      this.refreshChats();
      this.activity();
      if (Date.now() - this.lastCheck > 30000 && !this.refreshController) this.refresh();
    }, 5000);
  }
  private stop() {
    this.cancelDetails();
    this.flushNotes();
    clearInterval(this.timer); this.timer = undefined;
    clearTimeout(this.debounce);
    this.watched?.dispose(); this.watched = undefined;
    this.refreshController?.abort(); this.scan?.abort();
  }
  dispose() { this.stop(); this.panel?.dispose(); }
  changed() {
    if (!this.panel?.visible) return;
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.refresh(), 600);
  }
  private refresh() {
    if (!this.panel?.visible) return;
    this.refreshController?.abort();
    const controller = this.refreshController = new AbortController();
    this.lastCheck = Date.now();
    void this.load(controller.signal).catch(error => {
      if (!controller.signal.aborted) { this.current = undefined; this.failure(error); }
    }).finally(() => { if (this.refreshController === controller) this.refreshController = undefined; });
  }
  private list() {
    const pins = new Set(this.context.workspaceState.get<string[]>('dashboard.pins', []));
    const activity = new Map<string, number>();
    for (const row of this.chats()) for (const root of row.roots ?? []) {
      const id = folderKey(root);
      activity.set(id, Math.max(activity.get(id) ?? 0, row.recencyAt || Date.parse(row.updatedAt) || 0));
    }
    const groups = new Map<string, Group>();
    for (const repo of this.repositories()) {
      if (repo.rootUri.scheme !== 'file') continue;
      const root = repo.rootUri.fsPath, trees = repo.state?.worktrees ?? [];
      const main = path.normalize(trees.find(t => t.main)?.path ?? root), id = folderKey(main);
      const roots = [root, ...trees.map(t => t.path)].map(folderKey);
      const recent = Math.max(...roots.map(k => activity.get(k) ?? 0));
      if (!groups.has(id) || folderKey(root) === id) {
        groups.set(id, { id, name: this.label(main), root, roots, recent, pinned: pins.has(id) });
      }
    }
    this.groups = [...groups.values()].sort((a, b) => Number(b.pinned) - Number(a.pinned)
      || b.recent - a.recent || a.name.localeCompare(b.name));
  }
  private activityRows(group: Group) {
    const live = this.context.globalState.get('activityHooks.enabled', false);
    const now = Date.now();
    return this.chats().flatMap(row => {
      const fresh = live && !!row.activitySampledAt && now - row.activitySampledAt < 30000;
      const status = fresh ? row.activity : undefined;
      const folder = (status === 'working' || status === 'waiting') && row.activeFolder
        && group.roots.includes(row.activeFolder) ? row.activeFolder : undefined;
      // A label can associate chats with a repo. It cannot prove which checkout a chat uses.
      if (!folder && !row.roots?.some(root => group.roots.includes(folderKey(root)))) return [];
      return [{ id: row.id, title: row.title, status: status || 'unknown', folder,
        time: row.recencyAt || Date.parse(row.updatedAt) || 0 }];
    });
  }
  private activity(force = false) {
    const group = this.groups.find(g => g.id === this.selected);
    if (!group) return;
    const snapshot = { rows: this.activityRows(group), live: this.context.globalState.get('activityHooks.enabled', false),
      suggest: vscode.workspace.getConfiguration('codexNavigator').get('parallelSuggestions', false) };
    const text = JSON.stringify(snapshot);
    if (force || this.lastActivity !== text) this.send({ type: 'activity', id: group.id, ...snapshot });
    this.lastActivity = text;
  }

  // Linked worktrees can share a tab ID even when its selected checkout changes.
  private selectedCheckout(id: string, root: string) {
    return this.selected === id && !!this.current && folderKey(this.current.selected.root) === folderKey(root);
  }

  private async load(signal: AbortSignal) {
    this.list();
    const id = this.selected || this.context.workspaceState.get<string>('dashboard.selected');
    const group = this.groups.find(item => item.id === id) ?? this.groups[0];
    const projects = this.groups.map(({ id, name, pinned, root }) => ({ id, name, pinned, root }));
    this.send({ type: 'tabs', projects, id: group?.id ?? '' });
    if (!group || !this.selectedCheckout(group.id, group.root)) {
      this.cancelDetails();
      this.scan?.abort();
      this.scan = undefined;
      this.current = undefined;
    }
    if (!group) return;
    this.selected = group.id;
    const folders = await workFolders(group.root, signal);
    signal.throwIfAborted();
    const head = folders.selected.head;
    if (this.overview?.head !== head || this.overview.key !== folders.key) {
      this.cancelDetails();
      this.overview = undefined;
      try {
        const data = await readOverview(group.root, head, signal);
        signal.throwIfAborted();
        this.overview = { key: folders.key, head, data };
      } catch { signal.throwIfAborted(); } // Large Git output must not block tasks or notes.
    }
    const available = folders.states.filter(folder => !folder.unavailable);
    const profiles = available.length ? routingProfiles(this.home, available.map(folder => folder.root)) : undefined;
    let held: ReturnType<typeof reservations> | undefined;
    try { held = await reviewReservations(this.home, folders, this.chats(), signal); } catch { signal.throwIfAborted(); }
    const missingReservations = Array.from(held ?? []).flatMap(([id, record]) =>
      folders.registered.has(id) ? [] : [{ id, ...record }]);
    const states = await Promise.all(folders.states.map(async folder => ({ ...folder, id: folderKey(folder.root),
      reservation: held?.get(folderKey(folder.root)),
      routing: folder.unavailable ? 'Unavailable' : await routingFor(this.home, folder.root, profiles),
    })));
    signal.throwIfAborted();
    this.current = folders;
    group.roots = states.map(state => folderKey(state.root));
    const repository = this.repo(group.root);
    this.watched?.dispose();
    this.watched = repository?.state?.onDidChange?.(() => this.changed());
    const notes = this.profiles.shared('notes:' + folders.key, { notes: [''], revision: 0 });
    const disk = this.context.workspaceState.get<DiskStats>('dashboard.disk.v2.' + folderKey(group.root));
    this.send({ type: 'data', id: group.id, key: folders.key, root: folders.selected.root, head, states, missingReservations,
      reservationError: !held, canCreate: !!repository?.createWorktree && !!head, omitted: folders.omitted, stale: folders.stale,
      ...(this.overview?.sent ? {} : this.overview?.data), overviewUnavailable: !this.overview,
      fileView: this.context.workspaceState.get<string>('dashboard.fileView.' + folders.key),
      scanning: !!this.scan && !this.scan.signal.aborted, disk, ...notes });
    if (this.overview) this.overview.sent = true;
    this.activity(true);
  }
  private repo(root: string) {
    return this.repositories().find(r => r.rootUri.scheme === 'file' && folderKey(r.rootUri.fsPath) === folderKey(root));
  }

  private async inventory(root: string, id: string) {
    this.scan?.abort();
    const job = this.scan = new AbortController();
    let failed = false;
    try {
      const files: [string, number][] = [];
      const stats = await diskStats(root, job.signal, files);
      job.signal.throwIfAborted();
      if (!this.selectedCheckout(id, root) || !this.repo(root)) return;
      if (stats.groups.length <= 5000) await this.context.workspaceState.update('dashboard.disk.v2.' + folderKey(root), stats);
      job.signal.throwIfAborted();
      if (this.selectedCheckout(id, root) && this.repo(root)) this.send({ type: 'disk', id, stats, files });
    } catch {
      failed = !job.signal.aborted;
    } finally {
      if (this.scan === job) {
        this.scan = undefined;
        this.send({ type: failed ? 'scanError' : 'scanEnd', id });
      }
    }
  }
  private async reviewReservation(state: FolderSnapshot, id: string, generation: string) {
    const folder = state.states.find(item => folderKey(item.root) === id);
    if (folder?.unavailable || (!folder && state.registered.has(id))) return;
    const selected = (await reviewReservations(this.home, state, this.chats())).get(id);
    if (!selected || selected.generation !== generation || state !== this.current) { this.refresh(); return; }
    const replaced = selected.replaced;
    const panel = this.panel;
    const action = await vscode.window.showWarningMessage('Clear this folder reservation?', { modal: true,
      detail: (replaced?.root ?? folder?.root ?? 'Missing work folder in ' + state.selected.root) + '\n'
        + (replaced ? 'A different checkout now uses this path. Only the previous checkout\'s reservation will be cleared.\n' : '')
        + (selected.moved ? 'This work folder moved after it was reserved.\n' : '')
        + (selected.title || 'Local chat') + ' since ' + new Date(selected.started).toLocaleString()
        + '\n\nConfirm the chat and its tools have stopped. Clearing a reservation cannot stop edits or undo changes.',
    }, 'Clear reservation');
    if (action !== 'Clear reservation' || !panel || this.panel !== panel || !vscode.workspace.isTrusted
        || vscode.env.remoteName || this.current?.key !== state.key || !this.repo(state.selected.root)) return;
    const root = folder?.root ?? state.selected.root;
    const missing = folder ? undefined : replaced?.folder ?? id;
    if (!await clearReservation(this.home, state.key, root, generation, missing, replaced?.checkout)) {
      void vscode.window.showWarningMessage('The folder or reservation changed. Review Work folders again.');
    }
    this.refresh();
  }

  private async create(root: string, head: string, generation?: string) {
    if (this.creating || !head) return;
    this.creating = true;
    const panel = this.panel;
    try {
      const held = () => this.current && reservations(this.home, this.current.key, [], this.current.states).get(folderKey(root));
      if (generation && held()?.generation !== generation) { this.refresh(); return; }
      const topic = generation ? 'task-' + randomBytes(4).toString('hex') : await vscode.window.showInputBox({ title: 'Start separate work', prompt: 'Short task name for a new local branch',
        placeHolder: 'keyboard-navigation', validateInput: value => /^[a-z0-9][a-z0-9-]{0,47}$/.test(value) ? undefined : 'Use lowercase letters, numbers, or hyphens.' });
      if (!topic) return;
      const branch = 'navigator/' + topic;
      const folder = path.join(path.dirname(root), path.basename(root) + '-' + topic);
      if (await lstat(folder).catch(error => { if (error.code !== 'ENOENT') throw error; })) {
        void vscode.window.showWarningMessage('This folder already exists. Choose a different task name.'); return;
      }
      const preview = generation ? undefined : await localChanges(root);
      const dirty = !!preview?.raw, copy = 'Current working state';
      const options = dirty && preview.supported ? ['Last commit', copy] : ['Create folder'];
      const summary = dirty ? '\n\n' + preview.tracked + ' tracked changes, ' + preview.untracked.length + ' untracked files. ' +
        (preview.supported ? 'Last commit starts clean. Current working state also copies saved edits and new files, preserving staging.'
          : 'Only the last commit is available for conflicts, links, or unsupported paths.') : '';
      const action = await vscode.window.showInformationMessage(generation ? 'Prepare a folder from the last commit?' : 'Create a separate work folder?', { modal: true,
        detail: branch + ' from ' + head.slice(0, 10) + '\n' + folder + summary +
          '\n\nYour original folder and chats stay here. VS Code copy and symlink settings may also apply.' }, ...options);
      if (!action || !options.includes(action) || panel !== this.panel || !vscode.workspace.isTrusted) return;
      const repo = this.repo(root);
      if (await lstat(folder).catch(error => { if (error.code !== 'ENOENT') throw error; })) {
        void vscode.window.showWarningMessage('The destination is now occupied. Choose another folder.'); return;
      }
      if (!repo?.createWorktree || this.current?.selected.root !== root || this.current.selected.head !== head
          || (await gitRead(root, ['rev-parse', 'HEAD'])).trim() !== head
          || await repositoryIdentity(root) !== this.current.key) {
        void vscode.window.showWarningMessage('The source changed. Review the folder and try again.'); return;
      }
      let snapshot;
      if (action === copy && preview) {
        try { snapshot = await captureChanges(root, head, preview); }
        catch {
          void vscode.window.showWarningMessage('Could not copy this working state. Check for new edits, links, or large files. No folder was created.');
          return;
        }
      }
      if (panel !== this.panel || !vscode.workspace.isTrusted || this.current?.selected.root !== root) return;
      if (snapshot && (await lstat(folder).catch(error => { if (error.code !== 'ENOENT') throw error; }) ||
          (await gitRead(root, ['rev-parse', 'HEAD'])).trim() !== head || snapshot.key !== this.current.key)) {
        void vscode.window.showWarningMessage('The repository or destination changed. Review it before retrying.'); return;
      }
      if (generation && held()?.generation !== generation) {
        void vscode.window.showWarningMessage('The reservation changed. Review Work folders before continuing.');
        this.refresh(); return;
      }
      const destination = await repo.createWorktree({ path: folder, branch, commitish: head, noTrack: true });
      if (folderKey(destination) !== folderKey(folder) || folderKey(await realpath(folder)) !== folderKey(folder)
          || await repositoryIdentity(folder) !== await repositoryIdentity(root)
          || (await gitRead(folder, ['rev-parse', 'HEAD'])).trim() !== head
          || (await gitRead(folder, ['branch', '--show-current'])).trim() !== branch) {
        throw Error('Unexpected checkout');
      }
      if (snapshot) {
        try {
          if (!vscode.workspace.isTrusted || panel !== this.panel) throw Error('Workspace changed');
          await applyChanges(destination, snapshot);
        } catch {
          this.refresh();
          void vscode.window.showWarningMessage('The new folder may contain a partial copy. Review ' + folder + ' before using it. The original is unchanged.');
          return;
        }
      }
      this.refresh();
      await this.guide(folder, branch);
    } catch {
      void vscode.window.showWarningMessage('Could not confirm the new worktree. Check Work folders before retrying. Nothing was removed.');
      this.refresh();
    } finally { this.creating = false; }
  }

  private async guide(root: string, branch: string) {
    const config = vscode.workspace.getConfiguration('codexNavigator');
    const folder = vscode.Uri.file(root);
    const allowed = !vscode.workspace.getWorkspaceFolder(folder) && vscode.workspace.workspaceFile?.scheme === 'file'
      && !config.get<string[]>('instructionScope', []).length && config.get('instructionRouting', false);
    const status = await routingFor(this.home, root);
    const action = await vscode.window.showInformationMessage('Choose this folder for a new chat', {
      modal: true, detail: root + '\n' + (branch || 'Detached HEAD') + ' · ' + status
        + '\n\nUse /project to select the folder in Codex. Before editing, verify the working directory, branch, permissions, and instructions. Existing chats stay where they are.'
        + (allowed ? '\n\nAdd to workspace saves this folder in the current workspace and includes it in instruction routing.' : ''),
    }, ...(allowed ? ['Add to workspace'] : []), 'Copy path', 'Open in new window');
    if (!action || !vscode.workspace.isTrusted) return;
    if (action === 'Copy path') { await vscode.env.clipboard.writeText(root); return; }
    if (!this.current || await repositoryIdentity(root) !== this.current.key) throw Error('Folder changed.');
    if (action === 'Open in new window') {
      await vscode.commands.executeCommand('vscode.openFolder', folder, { forceNewWindow: true }); return;
    }
    if (!allowed || !vscode.workspace.updateWorkspaceFolders(vscode.workspace.workspaceFolders?.length ?? 0, 0, { uri: folder })) {
      void vscode.window.showWarningMessage('Could not add the worktree. Check the workspace folders.');
    }
  }

  // Keep the latest edit in the host so closing the webview can flush it.
  private flushNotes() {
    clearTimeout(this.saveTimer);
    const draft = this.draft;
    if (!draft) return;
    this.draft = undefined;
    const { id, key, edit, revision, notes } = draft;
    let saved = false, retryable = false;
    if (vscode.workspace.isTrusted) {
      try { saved = this.profiles.saveNotes(key, revision, notes, draft.images, draft.uploads); }
      catch { retryable = true; }
    }
    this.lastSave = { type: 'saved', id, key, edit, revision, saved, retryable };
    this.send(this.lastSave);
  }

  private cancelDetails() {
    for (const job of this.detailJobs.values()) job.abort();
    this.detailJobs.clear();
  }

  private async fileDetail(group: Group, state: FolderSnapshot, message: any) {
    const { type, key, head, request } = message;
    const { root, id } = group;
    const overview = this.overview;
    if (!overview || key !== state.key || key !== overview.key || head !== state.selected.head || head !== overview.head
      || !Number.isSafeInteger(request) || request < 1 || vscode.env.remoteName || !vscode.workspace.isTrusted) return;
    this.detailJobs.get(type)?.abort();
    const job = new AbortController();
    this.detailJobs.set(type, job);
    const reply = { type, id, key, head, request };
    const current = () => !job.signal.aborted && this.selected === id && this.current?.key === key
      && this.current?.selected.head === head && this.panel?.visible && vscode.workspace.isTrusted;
    try {
      const identity = await checkoutIdentity(root, job.signal);
      const here = state.states.find(s => folderKey(s.root) === folderKey(root));
      if (identity.repo !== key || identity.checkout !== here?.checkout) throw Error('Checkout changed');
      if (!current()) return;
      if (type === 'inspect') {
        const name = message.path;
        if (typeof name !== 'string') return;
        const tracked = overview.data.files.some(([p]) => p === name);
        const edited = here.edits.includes(name);
        if ((!tracked && !edited) || (message.diff && (!tracked || !edited))) return;
        const uri = vscode.Uri.file(await checkedDashboardPath(root, name, false));
        if (!current()) return;
        if (message.diff) {
          const api = vscode.extensions.getExtension('vscode.git')?.exports?.getAPI(1);
          if (!api?.toGitUri) throw Error('Git comparison unavailable');
          await vscode.commands.executeCommand('vscode.diff', api.toGitUri(uri, head), uri,
            path.basename(name) + ' (' + head.slice(0, 9) + ' to working file)');
        } else await vscode.window.showTextDocument(uri, { preview: true });
      } else {
        const result = type === 'history' ? await readFileHistory(root, head, message.range, job.signal)
          : await readDiskFolder(root, message.folder, job.signal);
        if (current()) this.send({ ...reply, ...result });
      }
    } catch {
      if (current()) {
        if (type === 'inspect') void vscode.window.showWarningMessage('Could not open this file. Check the working folder and Git access.');
        else this.send(reply);
      }
    } finally {
      if (this.detailJobs.get(type) === job) this.detailJobs.delete(type);
    }
  }

  private async receive(message: any) {
    if (!message || typeof message.type !== 'string') return;
    const { type, id } = message;
    if (type === 'ready' || type === 'refresh') {
      if (this.overview) this.overview.sent = false;
      if (type === 'ready') this.start(); else this.refresh();
      return;
    }
    if (type === 'layout') {
      const sizes = dashboardLayout(message.sizes);
      try {
        await this.context.workspaceState.update('dashboard.layout', Object.keys(sizes).length ? sizes : undefined);
      } catch {
        void vscode.window.showWarningMessage('Could not save dashboard panel sizes for this workspace.');
      }
      return;
    }
    const group = this.groups.find(item => item.id === id);
    if (type === 'noteImage') {
      const { key, imageId } = message;
      if (group && id === this.selected && this.current && key === this.current.key && typeof imageId === 'string') {
        const bytes = this.profiles.noteImage(key, imageId);
        this.send({ type, id, key, imageId, bytes });
      }
      return;
    }
    if (type === 'notes') {
      const { key, edit, previous, notes, images, uploads } = message;
      let revision = message.revision;
      if (!group || id !== this.selected || !this.current || key !== this.current.key ||
          !Number.isSafeInteger(revision) || !Number.isSafeInteger(edit) || !Array.isArray(notes)) {
        this.send({ type: 'saved', id, key, edit, revision, saved: false, retryable: true });
        return;
      }
      // Only continue this panel's own edit chain. Another window must still pass
      // the original SQLite revision check, even if its update arrived mid-save.
      if (previous !== undefined) {
        const prior = this.draft ?? this.lastSave;
        if (!prior || prior.key !== key || prior.id !== id || prior.edit !== previous || ('saved' in prior && !prior.saved)) {
          this.send({ type: 'saved', id, key, edit, revision, saved: false });
          return;
        }
        revision = prior.revision + ('saved' in prior ? 1 : 0);
      } else if (this.draft) this.flushNotes();
      this.draft = { id, key, revision, edit, notes, images, uploads };
      clearTimeout(this.saveTimer);
      // A following text edit only carries IDs. Save new bytes before it can replace this draft.
      if (uploads?.length) this.flushNotes();
      else this.saveTimer = setTimeout(() => this.flushNotes(), 180);
      return;
    }
    if (type === 'flushNotes') { this.flushNotes(); return; }
    if (!group) return;
    if (type === 'select') {
      this.cancelDetails(); this.current = undefined; this.scan?.abort(); this.selected = id;
      this.refresh();
      await this.context.workspaceState.update('dashboard.selected', id);
      return;
    }
    if (type === 'pin') {
      const pins = new Set(this.context.workspaceState.get<string[]>('dashboard.pins', []));
      if (pins.has(id)) pins.delete(id); else pins.add(id);
      await this.context.workspaceState.update('dashboard.pins', [...pins]);
      this.refresh(); return;
    }
    const state = this.current;
    if (!state || !this.selectedCheckout(id, group.root) || !this.repo(group.root)) return;
    if (type === 'history' || type === 'diskFolder' || type === 'inspect') {
      await this.fileDetail(group, state, message);
      return;
    }
    if (type === 'fileView') {
      if (message.key !== state.key || !['recent', 'active', 'tree', 'size', 'flow', 'compact', 'matrix',
        'treemap', 'structure', 'skyline', 'sunburst'].includes(message.view)) return;
      try {
        await this.context.workspaceState.update('dashboard.fileView.' + state.key,
          message.view === 'recent' ? undefined : message.view);
      } catch {
        void vscode.window.showWarningMessage('Could not save the file view for this repository.');
      }
      return;
    }
    if (type === 'chat' && this.activityRows(group).some(row => row.id === message.chat)) await openSidebarChat(message.chat);
    if (type === 'setup') await vscode.commands.executeCommand('codexNavigator.setUp');
    if (type === 'scan') await this.inventory(group.root, id);
    if (type === 'cancel') this.scan?.abort();
    if (type === 'create' && message.head === state.selected.head) await this.create(state.selected.root, message.head);
    if (type === 'prepare' && typeof message.generation === 'string' && message.generation && message.head === state.selected.head) {
      await this.create(state.selected.root, message.head, message.generation);
    }
    if (type === 'clearReservation' && typeof message.folder === 'string' && typeof message.generation === 'string') {
      await this.reviewReservation(state, message.folder, message.generation);
    }
    if (type === 'guide' && Number.isInteger(message.index)) {
      const folder = state.states[message.index];
      if (folder && !folder.unavailable && folderKey(folder.root) === message.folder
          && await repositoryIdentity(folder.root) === state.key) await this.guide(folder.root, folder.branch);
    }
  }
}
