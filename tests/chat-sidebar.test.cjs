'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture(stored = new Map()) {
  const id = '00000000-0000-0000-0000-000000000001', calls = [], contexts = [], sent = [], commands = new Map();
  let receive, disposed, visibleChanged;
  const uri = value => ({ ...value, fsPath: value.path, toString: () => `${value.scheme}://${value.authority}${value.path}` });
  const vscode = { Uri: { from: uri, file: root => uri({ scheme: 'file', path: root }), joinPath: (base, ...parts) => ({ fsPath: path.join(base.fsPath, ...parts) }) },
    env: { uriScheme: 'vscode' }, workspace: { isTrusted: true, getConfiguration: () => ({ get: (_key, fallback) => fallback, inspect: () => undefined }) }, window: { showInformationMessage: async text => calls.push(['info', text]) },
    extensions: { getExtension: () => ({ activate: async () => {} }) },
    commands: { executeCommand: async (...args) => { (args[0] === 'setContext' ? contexts : calls).push(args); },
      registerCommand: (name, fn) => { commands.set(name, fn); return { dispose: () => commands.delete(name) }; } } };
  const exports = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../dist/chat-sidebar'), 'utf8'), { exports,
    require: name => name === 'vscode' ? vscode : name.startsWith('./') ? require('../dist/' + name.slice(2)) : require(name),
    setInterval: () => 1, clearInterval() {} });
  const context = { globalState: { get: (key, fallback) => stored.get(key) ?? fallback, update: async (key, value) => { stored.set(key, value); } }, extensionUri: { fsPath: path.resolve('.') }, extensionPath: path.resolve('.') };
  context.workspaceState = context.globalState;
  const sidebar = new exports.ChatSidebar(context, async () => [{ id, title: 'A', label: 'Repo', colour: '#123456', starred: false }]);
  const view = { visible: true, webview: { cspSource: 'vscode-webview:', asWebviewUri: v => v.fsPath,
    postMessage: async m => { sent.push(m); return true; }, onDidReceiveMessage: fn => { receive = fn; return { dispose() {} }; } },
    onDidDispose: fn => { disposed = fn; return { dispose() {} }; }, onDidChangeVisibility: fn => { visibleChanged = fn; return { dispose() {} }; } };
  sidebar.activityReady = async () => ({ ready: true, message: 'Hook delivery is verified.' });
  sidebar.resolveWebviewView(view);
  return { sidebar, calls, contexts, sent, id, view, exports, vscode, commands, stored, visibilityChanged: () => visibleChanged(), receive: m => sidebar.receive(m) };
}

test('account reload distinguishes fresh idle activity from missing, stale, and disabled monitoring', () => {
  const f = fixture();
  try {
    const now = Date.now();
    f.stored.set('activityHooks.enabled', true);
    assert.equal(f.sidebar.hasActiveWork, undefined);
    f.sidebar.rows = [{ activity: 'idle', activitySampledAt: now }];
    assert.equal(f.sidebar.hasActiveWork, false);
    f.sidebar.rows.push({ activity: 'unknown', activitySampledAt: now });
    assert.equal(f.sidebar.hasActiveWork, undefined);
    f.sidebar.rows.push({ activity: 'waiting', activitySampledAt: now });
    assert.equal(f.sidebar.hasActiveWork, true);
    f.sidebar.rows = [{ activity: 'ready', activitySampledAt: now - 31000 }];
    assert.equal(f.sidebar.hasActiveWork, undefined);
    f.stored.set('activityHooks.enabled', false);
    f.sidebar.rows = [{ activity: 'idle', activitySampledAt: now }];
    assert.equal(f.sidebar.hasActiveWork, undefined);
  } finally { f.sidebar.dispose(); }
});

test('external chat links preserve VS Code window routing and reject nonlocal or invalid chats', async () => {
  const f=fixture();
  try {
    let resolved=0;
    f.vscode.env.uriScheme='vscode-insiders';
    f.vscode.env.asExternalUri=async uri=>{
      resolved++; assert.equal(uri.scheme,'vscode-insiders'); assert.equal(uri.authority,'openai.chatgpt'); assert.equal(uri.path,'/local/'+f.id);
      return {toString:()=>uri.toString()+'?windowId='+resolved};
    };
    assert.equal(await f.exports.externalChatLink(f.id),'vscode-insiders://openai.chatgpt/local/'+f.id+'?windowId=1');
    assert.match(await f.exports.externalChatLink(f.id),/windowId=2$/,'each notification resolves the current window');
    await assert.rejects(f.exports.externalChatLink('../other'),/saved local/);
    f.vscode.env.remoteName='ssh'; await assert.rejects(f.exports.externalChatLink(f.id),/saved local/);
    assert.equal(resolved,2);
  } finally { f.sidebar.dispose(); }
});

test('notification observation uses eligible rows and stops with the hidden view', async () => {
  const f = fixture(), observed = []; let stopped = 0;
  f.sidebar.onActivities = rows => observed.push(rows.map(row => row.id));
  f.sidebar.onMonitoringStopped = () => stopped++;
  try {
    await f.sidebar.refresh(); assert.deepEqual([...observed[0]], [f.id]);
    f.view.visible = false; f.visibilityChanged(); await f.sidebar.refresh();
    assert.equal(stopped, 1); assert.equal(observed.length, 1);
    f.sidebar.profileChanged(); assert.equal(stopped, 2);
  } finally { f.sidebar.dispose(); }
});

test('dashboard keeps older activity available, honours hidden chats and leaves hidden-view notifications off', async () => {
  const f = fixture(), observed = [];
  try {
    f.view.visible = false;
    f.sidebar.readChats = async () => [{ id: f.id, title: 'Old', recencyAt: 1, roots: ['repo'] }];
    f.sidebar.onActivities = rows => observed.push(rows);
    f.stored.set('chatNames.v1', { [f.id]: 'Custom title' });
    await f.sidebar.refresh(true);
    assert.equal(f.sidebar.dashboardChats[0].title, 'Custom title');
    assert.equal(f.sent.at(-1).rows.length, 0, 'the sidebar still applies its recent-only filter');
    f.stored.set('hiddenChats.v1', { [f.id]: 'Old' });
    await f.sidebar.refresh(true);
    assert.equal(f.sidebar.dashboardChats.length, 0);
    assert.deepEqual(observed, []);
  } finally { f.sidebar.dispose(); }
});

test('a failed refresh invalidates idle activity until the next successful sample', async t => {
  const { SessionSearchLimitError } = require('../dist/scope-store');
  const f = fixture(new Map([['activityHooks.enabled', true]]));
  t.after(() => f.sidebar.dispose());
  f.view.visible = false;
  const idle = async () => [{ id: f.id, title: 'Saved work', activity: 'idle', activitySampledAt: Date.now() }];
  for (const error of [new SessionSearchLimitError(), new Error('Activity unavailable')]) {
    f.sidebar.readChats = idle;
    await f.sidebar.refresh(true);
    assert.equal(f.sidebar.hasActiveWork, false);
    f.sidebar.readChats = async () => { throw error; };
    await f.sidebar.refresh(true);
    assert.equal(f.sidebar.hasActiveWork, undefined);
    assert.equal(f.sidebar.rows[0].title, 'Saved work');
  }
  f.sidebar.readChats = async () => [{ id: f.id, activity: 'working', activitySampledAt: Date.now() }];
  await f.sidebar.refresh(true);
  assert.equal(f.sidebar.hasActiveWork, true);
});

test('session exhaustion keeps dashboard titles without carrying stale activity across profiles', async t => {
  const { SessionSearchLimitError } = require('../dist/scope-store');
  const f = fixture();
  t.after(() => f.sidebar.dispose());
  f.view.visible = false;
  f.sidebar.readChats = async () => [{ id: f.id, title: 'Saved work', roots: ['repo'], activity: 'working',
    activeFolder: 'held', activitySampledAt: Date.now(), questionCount: 1 }];
  await f.sidebar.refresh(true);
  assert.equal(f.sidebar.dashboardChats[0].activeFolder, 'held');
  f.sidebar.readChats = async () => { throw new SessionSearchLimitError(); };
  await f.sidebar.refresh(true);
  const row = f.sidebar.dashboardChats[0];
  assert.equal(row.title, 'Saved work');
  assert.equal(row.activity, 'unknown');
  assert.equal(row.activeFolder, undefined);
  assert.equal(row.activitySampledAt, undefined);
  assert.equal(row.questionCount, 0);
  f.stored.set('hiddenChats.v1', { [f.id]: 'Saved work' });
  await f.sidebar.refresh(true);
  assert.equal(f.sidebar.dashboardChats.length, 0);
  f.stored.delete('hiddenChats.v1');
  f.sidebar.readChats = async () => [{ id: f.id, title: 'Recovered' }];
  await f.sidebar.refresh(true);
  assert.equal(f.sidebar.dashboardChats[0].title, 'Recovered');
  f.sidebar.profileChanged();
  assert.equal(f.sidebar.dashboardChats.length, 0);
});

test('usage actions toggle live title details without opening a dialog', async () => {
  const f = fixture();
  const selected = { selected: true, usage: { primary: { usedPercent: 25, windowDurationMins: 300 },
    secondary: { usedPercent: 60, windowDurationMins: 10080 }, credits: { hasCredits: true, unlimited: false, balance: 1250.99 } } };
  const state = { enabled: true, supported: true, accounts: [selected] };
  f.sidebar.accounts = { snapshot: () => state };
  const context = () => f.contexts.filter(call => call[0] === 'setContext' && call[1] === 'codexNavigator.usageIndicator').at(-1)?.[2];
  try {
    await f.sidebar.publishAccounts(); assert.equal(context(), '75'); assert.equal(f.view.description, '');
    await f.sidebar.refresh(); assert.equal(f.view.description, '');
    selected.usage.secondary.usedPercent = 100;
    await f.sidebar.publishAccounts(); assert.equal(context(), 'credits');
    await f.commands.get('codexNavigator.usage.credits')();
    assert.equal(f.view.description, '5h 75% · Week 0% · ' + (1250).toLocaleString() + ' credits');
    assert.ok(!f.calls.some(call => call[0] === 'info'), 'click does not open a dialog');
    selected.usage.secondary.usedPercent = 60;
    f.vscode.workspace.getConfiguration = () => ({ get: (key, fallback) => key === 'usageIconColours' ? false : fallback, inspect: () => undefined });
    await f.sidebar.publishAccounts(); assert.equal(context(), 'neutral75');
    await f.commands.get('codexNavigator.usage.neutral75')(); assert.equal(f.view.description, '');
    state.enabled = false; await f.sidebar.publishAccounts(); assert.equal(context(), '');
    f.sidebar.profiles = { current: { id: 'work', name: 'Work' }, get: (key, fallback) =>
      key === 'profileView.v1' ? { workspaceOnly: true } : key === 'profileSelection.v1' ? {} : fallback };
    await f.sidebar.publishAccounts(); assert.equal(f.view.description, 'Work / Workspace / Selected chats');
  } finally { f.sidebar.dispose(); }
});

test('usage detail preference survives recreation, updates on refresh, and remembers hiding', async () => {
  const first = fixture();
  const state = { enabled: true, supported: true, accounts: [{ selected: true,
    usage: { primary: { usedPercent: 20, windowDurationMins: 10080 }, credits: { hasCredits: true, balance: 900.99 } } }] };
  first.sidebar.accounts = { snapshot: () => state };
  await first.sidebar.publishAccounts(); assert.equal(first.view.description, '');
  await first.commands.get('codexNavigator.usage.80')();
  assert.equal(first.view.description, 'Week 80% · 900 credits');
  first.sidebar.dispose();
  const restored = fixture(first.stored);
  restored.sidebar.accounts = { snapshot: () => state };
  try {
    await restored.sidebar.publishAccounts(); assert.equal(restored.view.description, 'Week 80% · 900 credits');
    state.accounts[0].usage.primary.usedPercent = 85;
    state.accounts[0].usage.credits.balance = 800.5;
    await restored.sidebar.publishAccounts(); assert.equal(restored.view.description, 'Week 15% · 800 credits');
    await restored.commands.get('codexNavigator.usage.80')();
    assert.equal(restored.view.description, '', 'even an older icon action toggles current details');
    assert.equal(restored.stored.get('usageDetails.visible.v1'), false);
    assert.ok(!restored.calls.some(call => call[0] === 'info'));
  } finally { restored.sidebar.dispose(); }
  const hidden = fixture(first.stored);
  try { hidden.sidebar.accounts = { snapshot: () => state }; await hidden.sidebar.publishAccounts(); assert.equal(hidden.view.description, ''); }
  finally { hidden.sidebar.dispose(); }
});

test('opening accounts delivers once whether the view becomes ready before or after focus', async () => {
  for (const readyFirst of [true, false]) {
    const f = fixture();
    let releaseFocus;
    f.vscode.commands.executeCommand = name => name === 'setContext' ? Promise.resolve() : new Promise(resolve => { releaseFocus = resolve; });
    f.sidebar.accounts = { snapshot: () => ({}), refresh: async () => {} };
    try {
      const opening = f.sidebar.showAccounts();
      if (readyFirst) await f.receive({ type: 'ready' });
      releaseFocus();
      await opening;
      if (!readyFirst) await f.receive({ type: 'ready' });
      await f.receive({ type: 'refresh' });
      assert.equal(f.sent.filter(message => message.type === 'accountsOpen').length, 1);
    } finally { f.sidebar.dispose(); }
  }
});

test('native menu actions use their captured row ID and reject missing or foreign context', async () => {
  const f = fixture(); await f.sidebar.refresh();
  const action = f.commands.get('codexNavigator.sidebar.colour');
  for (const value of [undefined, {}, { webviewSection: 'elsewhere', navigatorChatId: f.id },
    { webviewSection: 'navigatorChat', navigatorChatId: '../other' },
    { webviewSection: 'navigatorChat', navigatorChatId: '00000000-0000-0000-0000-000000000002' }]) await action(value);
  assert.equal(f.calls.length, 0);
  await action({ webviewSection: 'navigatorChat', navigatorChatId: f.id });
  assert.equal(f.calls[0][0], 'codexNavigator.setChatColour');
  assert.equal(f.calls[0][1].path, '/local/' + f.id);
  f.sidebar.dispose(); assert.equal(f.commands.size, 0);
});

test('sidebar validates row identity and actions before running existing chat commands', async () => {
  const f = fixture(); await f.receive({ type: 'ready' });
  assert.equal(f.sent[0].rows.length, 1);
  for (const message of [{ type: 'open', id: '../other' }, { type: 'action', id: f.id, action: '__proto__' },
    { type: 'open', id: '00000000-0000-0000-0000-000000000002' }]) await f.receive(message);
  assert.equal(f.calls.length, 0);
  await f.receive({ type: 'action', id: f.id, action: 'colour' });
  assert.equal(f.calls[0][0], 'codexNavigator.setChatColour');
  assert.equal(f.calls[0][1].path, '/local/' + f.id);
  await f.receive({ type: 'action', id: f.id, action: 'repositories' });
  assert.equal(f.calls[1][0], 'codexNavigator.assignRepository');
  f.sidebar.dispose(); await f.receive({ type: 'open', id: f.id }); assert.equal(f.calls.length, 2);
});

test('sidebar links use the existing Codex extension URI handler and reject unavailable targets', async () => {
  const f = fixture(); await f.exports.openSidebarChat(f.id);
  assert.equal(f.calls[0][0], 'vscode.open');
  assert.equal(f.calls[0][1].toString(), 'vscode://openai.chatgpt/local/' + f.id);
  await assert.rejects(f.exports.openSidebarChat('not-a-chat'), /saved local/);
  f.vscode.env.remoteName = 'ssh'; await assert.rejects(f.exports.openSidebarChat(f.id), /local VS Code/);
  f.vscode.env.remoteName = undefined; f.vscode.extensions.getExtension = () => undefined;
  await assert.rejects(f.exports.openSidebarChat(f.id), /Install and enable/);
});

test('hidden and disposed sidebar views stop history reads', async () => {
  const f = fixture(); f.view.visible = false; await f.sidebar.refresh(); assert.equal(f.sent.length, 0);
  f.view.visible = true; await f.sidebar.refresh(); assert.equal(f.sent.length, 1);
  f.sidebar.dispose(); await f.sidebar.refresh(); assert.equal(f.sent.length, 1);
});

test('Navigator renames preserve the Codex title and expose reset only for custom names', async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  const menu = manifest.contributes.menus['webview/context'];
  assert.equal(menu.some(item => item.command === 'codexNavigator.sidebar.originalName'), false);
  assert.match(menu.find(item => item.command === 'codexNavigator.sidebar.resetName').when, /&& navigatorHasCustomName$/);
  assert.equal(manifest.contributes.commands.find(item => item.command === 'codexNavigator.sidebar.resetName').title, 'Reset Chat Name');
  const f=fixture();await f.sidebar.refresh();
  assert.equal(f.sent.at(-1).rows[0].hasCustomName, false);
  const target={webviewSection:'navigatorChat',navigatorChatId:f.id};
  f.vscode.window.showInputBox=async options=>{assert.equal(options.value,'A');assert.match(options.prompt,/Codex name: A/);return 'My chat';};
  await f.commands.get('codexNavigator.sidebar.rename')(target);
  let row=f.sent.at(-1).rows[0];
  assert.equal(row.title,'My chat');assert.equal(row.originalTitle,'A');assert.equal(row.hasCustomName,true);
  assert.match(row.tooltip,/Codex name: A/);assert.equal(f.sidebar.rows[0].title,'A');
  await f.commands.get('codexNavigator.sidebar.originalName')(target);
  assert.deepEqual(f.calls.at(-1),['info','A']);
  f.sidebar.readChats=async()=>[{id:f.id,title:'New Codex title',label:'Repo',tooltip:'Details',starred:false}];
  await f.sidebar.refresh();row=f.sent.at(-1).rows[0];
  assert.equal(row.title,'My chat');assert.equal(row.originalTitle,'New Codex title');
  await f.commands.get('codexNavigator.sidebar.resetName')(target);
  row=f.sent.at(-1).rows[0];assert.equal(row.title,'New Codex title');assert.equal(row.hasCustomName,false);
  assert.equal(f.calls.some(call=>call[0]==='vscode.open'),false,'renaming never opens or modifies Codex');
  f.sidebar.dispose();
});

test('cancelled, invalid and disposed rename dialogs preserve saved names', async () => {
  const f=fixture();await f.sidebar.refresh();
  const target={webviewSection:'navigatorChat',navigatorChatId:f.id};
  for(const result of [undefined,'x'.repeat(201),'bad\nname']) {
    f.vscode.window.showInputBox=async()=>result;
    await f.commands.get('codexNavigator.sidebar.rename')(target);
    assert.equal(f.stored.has('chatNames.v1'),false);
  }
  f.vscode.window.showInputBox=async()=>{f.sidebar.dispose();return 'Too late';};
  await f.commands.get('codexNavigator.sidebar.rename')(target);
  assert.equal(f.stored.has('chatNames.v1'),false);
  f.sidebar.dispose();
});


test('in-panel colour results are token-bound, validated and cancelled without saving', async () => {
 const f=fixture(); const options={title:'Chat',initial:'#123456',resetLabel:'Automatic',recent:[],repositories:[]};
 await f.sidebar.refresh(); const choice=f.sidebar.pickColour(options); await new Promise(setImmediate);
 const token=f.sent.at(-1).token;
 await f.receive({type:'colourResult',token:'wrong',colour:'#abcdef'});
 await f.receive({type:'colourResult',token,colour:'invalid'});
 assert.equal(f.sent.at(-1).type,'colour');
 await f.receive({type:'colourResult',token,colour:'#abc'});assert.equal(await choice,'#AABBCC');
 const cancelled=f.sidebar.pickColour(options);await new Promise(setImmediate);
 await f.receive({type:'colourResult',token:f.sent.at(-1).token,cancel:true});assert.equal(await cancelled,undefined);
 f.sidebar.dispose();
});


test('goal messages require a visible known chat and the displayed goal; failed controls open native Codex', async () => {
 const f=fixture(),reads=[],changes=[];
 const goal={status:'active',objective:'Current goal',tokensUsed:0,createdAt:10};
 f.sidebar.goalHost={read:async ids=>{reads.push(ids);return ids.includes(f.id)?{[f.id]:goal}:{};},stop(){},
  change:async(id,expected)=>{changes.push(id);throw new Error('Runtime unavailable');}};
 await f.sidebar.refresh();
 await f.receive({type:'visibleChats',ids:[f.id,'other']});assert.equal(reads.at(-1).length,1);
 await f.receive({type:'goal',id:f.id,goal:{...goal,createdAt:9}});assert.equal(changes.length,0);
 assert.equal(f.sent.some(m=>m.type==='goalSettled'),true,'stale click releases its pending button');
 await f.receive({type:'goal',id:f.id,goal});assert.deepEqual(changes,[f.id]);
 assert.equal(f.calls[0][0],'vscode.open');assert.equal(f.calls[0][1].path,'/local/'+f.id);
 assert.ok(f.calls.some(call=>call[0]==='info'&&call[1].includes('Runtime unavailable')));
 f.sidebar.dispose();
});


test('hide and restore persist only Navigator visibility without invoking archive or delete', async () => {
  const f=fixture(); await f.sidebar.refresh();
  await f.commands.get('codexNavigator.sidebar.hide')({webviewSection:'navigatorChat',navigatorChatId:f.id});
  assert.equal(f.sent.at(-1).rows.length,0);assert.ok(f.stored.get('hiddenChats.v1')[f.id]);assert.equal(f.calls.length,0);
  f.vscode.window.showQuickPick=async choices=>choices;
  await f.sidebar.restoreHidden();assert.equal(f.sent.at(-1).rows.length,1);assert.equal(Object.keys(f.stored.get('hiddenChats.v1')).length,0);
});

test('24-hour filter uses interaction recency, preserves unknowns and can be disabled', async () => {
  const f=fixture();const now=Date.now();
  f.sidebar.readChats=async()=>[{id:f.id,title:'Old but working',updatedAt:new Date(now).toISOString(),recencyAt:now-86400001}];
  await f.sidebar.refresh();assert.equal(f.sent.at(-1).rows.length,0);
  f.stored.set('activitySeen.v1',{[f.id]:now});await f.sidebar.refresh();assert.equal(f.sent.at(-1).rows.length,1);
  f.stored.set('activitySeen.v1',{});f.vscode.workspace.getConfiguration=()=>({get:()=>false,inspect:()=>undefined});await f.sidebar.refresh();assert.equal(f.sent.at(-1).rows.length,1);
});

test('repository menu actions require a live workspace repository and captured chat identity',async()=>{
 const f=fixture();await f.receive({type:'ready'});
 const root=path.resolve('.');f.sidebar.readRepositories=()=>[{root,label:'Workspace repo'}];
 for(const message of [{type:'assignRepository',id:f.id,root:'outside'},{type:'assignRepository',id:'bad',root},{type:'repositoryColour',root:'outside'}])await f.receive(message);
 assert.equal(f.calls.length,0);
 await f.receive({type:'assignRepository',id:f.id,root});
 assert.equal(f.calls[0][0],'codexNavigator.assignRepository');assert.equal(f.calls[0][1].path,'/local/'+f.id);assert.equal(f.calls[0][2].fsPath,root);
 const colourAction=f.commands.get('codexNavigator.sidebar.repositoryColour');
 for (const value of [{},{webviewSection:'navigatorChat',navigatorRepositoryRoot:root},{webviewSection:'navigatorRepository',navigatorRepositoryRoot:'outside'}]) await colourAction(value);
 assert.equal(f.calls.length,1,'native repository context rejects wrong sections and unknown roots');
 await colourAction({webviewSection:'navigatorRepository',navigatorRepositoryRoot:root});assert.equal(f.calls[1][0],'codexNavigator.setRepositoryColour');assert.equal(f.calls[1][1].fsPath,root);
 f.sidebar.dispose();
});

test('saved chats, repository controls and the dashboard work before activity setup', async () => {
  const f = fixture();
  f.sidebar.activityReady = async () => ({ ready: false, message: '' });
  await f.receive({type:'ready'});
  assert.equal(f.sent.at(-1).welcome,false);
  assert.equal(f.sent.at(-1).activityNotice,'');
  assert.equal(f.sent.at(-1).rows.length,1);
  assert.equal(f.sidebar.dashboardChats[0].id,f.id);
  await f.receive({type:'open',id:f.id});
  assert.ok(f.calls.some(call=>call[0]==='vscode.open'));
  await f.sidebar.showControl('repositoryPage');
  assert.equal(f.sent.at(-1).type,'repositoryPage');
  assert.equal(f.stored.has('activityHooks.enabled'),false);
  f.sidebar.dispose();
});

test('verified setup keeps chats and an open colour picker available during hook problems', async () => {
  const f = fixture(); await f.receive({type:'welcomeSetup'});
  assert.deepEqual(f.calls,[['codexNavigator.setUp']]);
  assert.equal(f.stored.has('activityHooks.enabled'),false);
  await f.sidebar.refresh(); assert.equal(f.sent.at(-1).welcome,false);
  assert.equal(f.sent.at(-1).rows.length,1);
  const colourChoice=f.sidebar.pickColour({title:'Chat',initial:'#123456',recent:[],repositories:[]});
  await new Promise(setImmediate);
  f.sidebar.activityReady=async()=>({ready:false,message:'Open Hook Review and trust all Navigator hooks.'});
  await f.sidebar.refresh();
  assert.ok(f.sidebar.colour,'losing readiness preserves an open colour picker');
  assert.equal(f.sent.at(-1).welcome,false); assert.equal(f.sent.at(-1).rows.length,1);
  assert.match(f.sent.at(-1).activityNotice,/trust all/);
  f.sidebar.activityReady=async()=>{throw Error('Offline');};await f.sidebar.refresh();
  assert.equal(f.sent.at(-1).welcome,false);assert.equal(f.sent.at(-1).activityNotice,'');
  f.sidebar.activityReady=async()=>({ready:true,message:'Verified'});await f.sidebar.refresh();
  assert.equal(f.sent.at(-1).welcome,false);assert.equal(f.sent.at(-1).rows.length,1);
  f.sidebar.dispose();
  assert.equal(await colourChoice,undefined);
});

test('startup publishes cached chats before live reads settle and keeps actions usable on failure', async () => {
 const f=fixture();let rejectLive;
 f.sidebar.readStartup=async()=>[{id:f.id,title:'Saved title',label:'Repo',starred:false,updatedAt:new Date().toISOString()}];
 f.sidebar.readChats=()=>new Promise((_,reject)=>{rejectLive=reject;});
 f.stored.set('routingInvitation.v1',{handled:true});
 const loading=f.sidebar.refresh();await new Promise(setImmediate);
 assert.equal(f.sent.at(-1).rows[0].title,'Saved title');assert.equal(f.sent.at(-1).rows[0].activity,undefined);
 assert.equal(f.sent.at(-1).welcome,false,'cached chats are available before live reads');
 rejectLive(new Error('Metadata unavailable'));await loading;
 f.sidebar.readChats=async()=>{throw new Error('Still unavailable');};
 await f.receive({type:'open',id:f.id});assert.ok(f.calls.some(call=>call[0]==='vscode.open'));
 f.sidebar.dispose();
});


test('workspace filter uses exact repository associations and keeps unassigned and saved old chats', async t => {
  const f = fixture(); t.after(() => f.sidebar.dispose());
  fs.mkdirSync(path.join(__dirname, '..', '.codex-temp'), { recursive: true });
  const directory = fs.mkdtempSync(path.join(__dirname, '..', '.codex-temp', 'navigator-sidebar-profiles-'));
  const { ChatProfiles } = require('../dist/chat-profiles');
  const profiles = new ChatProfiles(directory, 'workspace', directory);
  t.after(() => { profiles.dispose(); fs.rmSync(directory, {recursive:true,force:true}); });
  f.sidebar.profiles = profiles;
  await profiles.update('profileView.v1', { workspaceOnly: true });
  const ids = [1,2,3,4].map(i => '00000000-0000-0000-0000-' + String(i).padStart(12,'0'));
  f.sidebar.readRepositories = () => [{ root: '/repo' }];
  f.sidebar.readChats = async () => ids.map((id,i) => ({ id,title:'Chat '+i,label:'Same display label',starred:i===0,recencyAt:1,
    roots:i===0?['/repo']:i===1?['/repository']:i===2?[]:['/repo/private'] }));
  await profiles.update('profileSelection.v1', Object.fromEntries(ids.map(id => [id,{id}])));
  await f.sidebar.refresh();
  assert.deepEqual(f.sent.at(-1).rows.map(row=>row.id), [ids[0],ids[2]], 'paths match exactly; unassigned remains available');
  await f.sidebar.setWorkspaceFilter(false);
  assert.equal(f.sent.at(-1).rows.length,4,'explicit selections bypass the age cutoff');
  const other=profiles.create('Other'); profiles.select(other); f.sidebar.profileChanged(); await f.sidebar.refresh();
  assert.equal(f.sent.at(-1).rows.length,1,'only favourite retained from supplied profile rows');
  await f.receive({type:'action',id:ids[0],action:'hide',profileId:'default'});
  assert.equal(profiles.get('hiddenChats.v1'),undefined,'stale profile menu cannot hide in new profile');
});

test('completed browsing in another workspace does not grant hook trust or hide chats', async t => {
  const f=fixture();t.after(()=>f.sidebar.dispose());
  f.sidebar.profiles={shared:()=>true,current:{id:'default',name:'Default'},get:(_key,fallback)=>fallback};
  f.sidebar.activityReady=async()=>({ready:false,message:'Review hooks in this workspace.'});
  await f.sidebar.refresh();
  assert.equal(f.sent.at(-1).welcome,false);
  assert.equal(f.sent.at(-1).rows.length,1);
  assert.equal(f.sent.at(-1).activityNotice,'Review hooks in this workspace.');
});
