const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function fixture(){
 const writes=[],messages=[],values=new Map();let receive,closed,changed;
 const choices={main:'',scopes:[],fallbackNames:[],enabled:false};
 let activity={enabled:false,installed:false,nodeAvailable:true,trusted:undefined,label:'Not installed',home:'C:/test-home',detail:''};
 const uri=p=>({fsPath:p,scheme:'file',toString:()=>p});const disposable=()=>({dispose(){}});
 const panel={visible:true,reveal(){},dispose(){closed();},onDidDispose(fn){closed=fn;},webview:{cspSource:'test:',asWebviewUri:uri=>uri.toString(),postMessage:async m=>messages.push(m),onDidReceiveMessage(fn){receive=fn;return disposable();}}};
 const api={env:{},ViewColumn:{Active:1},ConfigurationTarget:{Workspace:2,Global:1},Uri:{joinPath:(base,...parts)=>uri(path.join(base.fsPath,...parts))},
 window:{createWebviewPanel:()=>panel,showOpenDialog:async()=>undefined},extensions:{getExtension:()=>undefined},
 workspace:{isTrusted:true,workspaceFolders:[{name:'Fixture',uri:uri('C:/project')}],getConfiguration:()=>({get:(k,d)=>values.get(k)??d,update:async(...args)=>{writes.push(args);values.set(args[0],args[1]);}}),onDidChangeWorkspaceFolders:()=>disposable(),onDidChangeConfiguration:fn=>{changed=fn;return disposable();}},commands:{executeCommand:async(...args)=>args[0]==='codexNavigator.accountStatus'?{enabled:false,label:'Off',count:0}:writes.push(args)}};
 const exports={};vm.runInNewContext(fs.readFileSync(require.resolve('../dist/setup-page'),'utf8'),{exports,setInterval:()=>0,clearInterval(){},require:name=>{
  if(name==='vscode')return api;
  if(name==='./scope-store')return {codexHome:()=> 'C:/test-home'};
  if(name==='./agent-helper'){
    const snapshot=()=>{
      if(values.get('damaged'))throw Error('Ambiguous markers');
      return {instructions:'C:/AGENTS.md',before:values.get('globalText')};
    };
    return {checkSnapshot:require('../dist/agent-helper').checkSnapshot,prepareAgentHelper:snapshot,
      labelHelperStatus:()=>({...snapshot(),installed:false}),prepareLabelHelper:(home,enabled)=>({...snapshot(),home,enabled}),
      installAgentHelper:plan=>writes.push(['labels',plan.home,plan.enabled])};
  }
  if(name==='./routing-setup')return {routingChoices:()=>({...choices}),saveRoutingChoices:async()=>writes.push(['routing'])};
  if(name==='./routing-status')return {routingStatus:async()=>({label:'Ready',detail:'Ready'})};
  if(name==='./hook-setup')return {hookSetupStatus:async()=>activity,openHookReview:home=>writes.push(['review',home])};
  if(name==='./chat-activity')return {configureActivityHooks:async(...args)=>{
    writes.push(['hooks',...args]);activity={...activity,installed:args[2],enabled:args[2]};
  }};
  return name.startsWith('./')?require('../dist/'+name.slice(2)):require(name);
 }});
 const context={extensionPath:path.resolve(__dirname,'..'),extensionUri:uri(path.resolve(__dirname,'..')),subscriptions:[],globalState:{get:(k,d)=>values.get(k)??d,update:async(k,v)=>values.set(k,v)}};
 return {writes,messages,choices,api,values,panel,setActivity:value=>activity=value,open:()=>exports.openSetupPage(context),send:m=>receive(m),changed:()=>changed({affectsConfiguration:()=>true})};
}
test('free setup enables features and preserves hook and guidance removal',async()=>{
 const f=fixture();await f.open();await f.send({type:'ready'});
 for(const type of ['enableAccounts','installHooks','enableAutomaticLabels','saveRouting'])await f.send({type,revision:1});
 assert.ok(f.writes.some(m=>m[0]==='codexNavigator.enableAccounts'));
 assert.ok(f.writes.some(m=>m[0]==='hooks'&&m.at(-1)===true));
 assert.ok(f.writes.some(m=>m[0]==='labels'&&m.at(-1)===true));
 assert.equal(f.messages.some(m=>m.type==='error'&&/trial|licen[cs]e/.test(m.text)),false);
 await f.send({type:'disableHooks'});await f.send({type:'disableAutomaticLabels'});
 const revision=f.messages.filter(m=>m.type==='state').at(-1).revision;
 await f.send({type:'disableRouting',revision});
 assert.ok(f.writes.some(m=>m[0]==='hooks'&&m.at(-1)===false));
 assert.ok(f.writes.some(m=>m[0]==='labels'&&m.at(-1)===false));
 assert.ok(f.writes.some(m=>m[0]==='instructionRouting'&&m[1]===false));
 assert.ok(f.writes.findLastIndex(m=>m[0]==='codexNavigator.refreshInstructionRouting')>f.writes.findLastIndex(m=>m[0]==='instructionRouting'),'persist disabled routing before reporting success');
});

test('a failed routing publication reports an error instead of claiming removal succeeded',async()=>{
 const f=fixture();await f.open();await f.send({type:'ready'});
 const execute=f.api.commands.executeCommand;
 f.api.commands.executeCommand=async(...args)=>{if(args[0]==='codexNavigator.refreshInstructionRouting')throw Error('Routing write failed');return execute(...args);};
 await f.send({type:'disableRouting',revision:1});
 assert.ok(f.messages.some(m=>m.type==='error'&&m.text.includes('Routing write failed')));
 assert.ok(!f.messages.some(m=>m.type==='notice'&&m.text.includes('Routing is off')));
});
test('setup renders hook steps under CSP without changing files or accepting removed patch actions',async()=>{
 const f=fixture();await f.open();await f.send({type:'ready'});
 assert.ok(f.panel.webview.html.includes("default-src 'none'"));assert.ok(!f.panel.webview.html.includes('{{'));
 assert.ok(f.panel.webview.html.includes('Enable and open review terminal'));assert.ok(!f.panel.webview.html.includes('Enable Chat Labels'));
 for(const type of ['enableLabels','restoreLabels','restoreCodex','anything'])await f.send({type});
 assert.equal(f.writes.length,0);
});
test('explicit hook actions use only the configured home, record install time, and preserve routing',async()=>{
 const f=fixture();await f.open();await f.send({type:'ready'});await f.send({type:'installHooks',home:'C:/attacker'});
 assert.deepEqual(f.writes[0].slice(2),['C:/test-home',true]);assert.equal(f.values.get('activityHooks.enabled'),true);assert.ok(f.values.get('activityHooks.installedAt')>0);
 assert.deepEqual(f.writes.filter(w=>w[0]==='review'),[['review','C:/test-home']]);
 await f.send({type:'verifyHooks'});assert.equal(f.writes.filter(w=>w[0]==='review').length,1);
 await f.send({type:'reviewHooks'});assert.deepEqual(f.writes.at(-1),['review','C:/test-home']);
 await f.send({type:'disableHooks'});assert.equal(f.values.get('activityHooks.enabled'),false);assert.equal(f.writes.filter(w=>w[0]==='routing').length,0);
});
test('desktop review, reuse and quick setup respect feature boundaries',async()=>{
 const desktop=fixture();await desktop.open();await desktop.send({type:'ready'});
 await desktop.send({type:'installDesktop'});
 assert.deepEqual(desktop.writes.map(w=>w[0]),['hooks']);
 const existing=fixture();existing.setActivity({enabled:false,installed:true,trusted:true,nodeAvailable:true});
 await existing.open();await existing.send({type:'ready'});await existing.send({type:'installHooks'});
 assert.deepEqual(existing.writes,[]);assert.equal(existing.values.get('activityHooks.enabled'),true);
 assert.equal(existing.values.has('activityHooks.installedAt'),false);
 const quick=fixture();await quick.open();await quick.send({type:'ready'});
 await quick.send({type:'enableRecommended'});
 assert.deepEqual(quick.writes.map(w=>w[0]),['hooks','labels','agentRepositoryLabels','review']);
 await quick.send({type:'enableSuggestions'});await quick.send({type:'disableSuggestions'});
 assert.deepEqual(quick.writes.slice(-2),[['parallelSuggestions',true,1],['parallelSuggestions',false,1]]);
});
test('status refresh never replaces drafts, while stale routing or loss of trust blocks saves',async()=>{
 const f=fixture();await f.open();await f.send({type:'ready'});const states=f.messages.filter(m=>m.type==='state').length;
 await f.send({type:'verifyHooks'});assert.equal(f.messages.filter(m=>m.type==='state').length,states);
 f.choices.main='Changed';f.changed();await f.send({type:'saveRouting',revision:1});assert.equal(f.writes.length,0);
 f.api.workspace.isTrusted=false;await f.send({type:'installHooks'});assert.equal(f.writes.length,0);
});
test('setup opens the owned view and optional focus setting without enabling either hooks or routing',async()=>{
 const f=fixture();await f.open();await f.send({type:'ready'});await f.send({type:'showNavigator'});await f.send({type:'focusSettings'});
 assert.deepEqual(f.writes,[['codexNavigator.chats.focus'],['workbench.action.openSettings','codexNavigator.detectChatFocus']]);
});
test('renderer updates activity without overwriting unsaved routing fields',()=>{
 const nodes=new Map();let receive;const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',hidden:false,textContent:'',addEventListener(){},replaceChildren(){},append(){},classList:{toggle(){}}});return nodes.get(id);};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../media/setup.js'),'utf8'),{acquireVsCodeApi:()=>({postMessage(){}}),document:{getElementById:node,querySelectorAll:()=>[],createElement:()=>node('item'),body:{setAttribute(){}}},window:{addEventListener:(_e,fn)=>receive=m=>fn({data:m})}});
 receive({type:'state',replaceChoices:true,choices:{main:'Saved',scopes:[],fallbackNames:[],enabled:false},routing:{label:'Ready',detail:''},repositories:[],activity:{nodeAvailable:true,label:'Not installed',home:'Home'}});
 node('main').value='Unsaved';receive({type:'stale'});receive({type:'activity',activity:{installed:true,enabled:true,nodeAvailable:true,trusted:false,label:'Review needed',home:'Home'}});
 assert.equal(node('main').value,'Unsaved');assert.equal(node('stale').hidden,false);assert.equal(node('activity-status').textContent,'Review needed');assert.equal(node('review-hooks').disabled,false);
 receive({type:'suggestions',enabled:true});
 assert.equal(node('parallel-status').textContent,'Waiting for approval');
 receive({type:'activity',activity:{installed:true,enabled:true,nodeAvailable:true,trusted:true,label:'Ready',home:'Home'}});
 assert.equal(node('parallel-status').textContent,'On');
 receive({type:'activity',activity:{installed:false,enabled:true,nodeAvailable:true,collectorOutdated:true,nextStep:'Update collector',home:'Home'}});
 assert.equal(node('parallel-status').textContent,'Check live activity');
 assert.equal(node('activity-status').textContent,'Update needed');
 assert.equal(node('install-hooks').hidden,false);
 assert.match(node('install-hooks').textContent,/Update collector/);
 const nextStep='VS Code does not have permission to run Node.js. Check your installation.';
 receive({type:'activity',activity:{nodeAvailable:false,label:'Node.js unavailable',nextStep,home:'Home'}});
 assert.equal(node('activity-next').textContent,nextStep);assert.equal(node('install-detail').textContent,nextStep);
 assert.equal(node('install-hooks').disabled,true);assert.equal(node('main').value,'Unsaved');
 assert.equal(node('node-help').hidden,false);assert.equal(node('download-node').hidden,false);
 assert.equal(node('verify-hooks').hidden,false);assert.equal(node('install-hooks').hidden,true);
 assert.equal(node('review-hooks').hidden,true);assert.equal(node('reload-hooks').hidden,true);
 receive({type:'activity',activity:{nodeAvailable:true,label:'Not installed',home:'Home'}});
 assert.equal(node('node-help').hidden,true);assert.equal(node('download-node').hidden,true);
 assert.equal(node('install-hooks').hidden,false);assert.equal(node('install-hooks').disabled,false);
 assert.equal(node('verify-hooks').hidden,true);assert.match(node('install-detail').textContent,/Node.js is available/);
 assert.equal(node('main').value,'Unsaved');
});

test('Node download opens only the official URL without changing setup',async()=>{
 const f=fixture(),opened=[];f.api.Uri.parse=value=>value;
 f.api.env.openExternal=async url=>{opened.push(url);return true;};
 await f.open();await f.send({type:'downloadNode',url:'https://example.invalid'});
 assert.deepEqual(opened,['https://nodejs.org/en/download']);assert.equal(f.writes.length,0);
 f.api.env.openExternal=async()=>false;await f.send({type:'downloadNode'});
 assert.ok(f.messages.some(m=>m.type==='error'&&m.text.includes('https://nodejs.org/en/download')));
});

test('label updates preserve enabled account status and removal controls',()=>{
 const nodes=new Map();let receive;const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',hidden:false,textContent:'',addEventListener(){},replaceChildren(){},append(){},classList:{toggle(){}}});return nodes.get(id);};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../media/setup.js'),'utf8'),{acquireVsCodeApi:()=>({postMessage(){}}),document:{getElementById:node,querySelectorAll:()=>[],createElement:()=>node('item'),body:{setAttribute(){}}},window:{addEventListener:(_e,fn)=>receive=m=>fn({data:m})}});
 receive({type:'accounts',accounts:{enabled:true,label:'Remembering accounts',detail:'Saved securely.',count:2}});
 for(const [present,expected] of [[true,'Needs repair'],[false,'Needs setup']]) {
  receive({type:'labels',labels:{enabled:true,installed:false,present}});
  assert.equal(node('labels-status').textContent,expected);
  assert.equal(node('enable-labels').hidden,false);
 }
 receive({type:'labels',labels:{enabled:false,present:true,instructions:'C:/home/AGENTS.md'}});
 assert.equal(node('labels-status').textContent,'Off - guidance remains');
 assert.match(node('labels-detail').textContent,/AGENTS\.md/);
 assert.equal(node('disable-labels').hidden,false);
 assert.equal(node('disable-labels').textContent,'Remove Reporting Guidance');
 for(const enabled of [true,false]) {
  receive({type:'labels',labels:{enabled,installed:enabled}});
  assert.equal(node('accounts-status').textContent,'Remembering accounts');
  assert.equal(node('accounts-detail').textContent,'Saved securely. Saved accounts: 2.');
  assert.equal(node('disable-accounts').hidden,false);
  assert.equal(node('enable-accounts').hidden,true);
 }
});

test('automatic label setup changes only its guidance and global label preference',async()=>{
 const f=fixture();await f.open();await f.send({type:'ready'});
 await f.send({type:'enableAutomaticLabels',home:'C:/attacker'});
 assert.deepEqual(f.writes,[['labels','C:/test-home',true],['agentRepositoryLabels',true,1]]);
 assert.equal(f.messages.filter(m=>m.type==='state').length,1);assert.ok(f.messages.some(m=>m.type==='labels'));
 await f.send({type:'disableAutomaticLabels'});
 assert.deepEqual(f.writes.slice(-2),[['agentRepositoryLabels',false,1],['labels','C:/test-home',false]]);
 assert.equal(f.values.has('activityHooks.enabled'),false);
});

test('damaged instructions cannot prevent turning reports off',async()=>{
 const f=fixture();f.values.set('damaged',true);f.values.set('agentRepositoryLabels',true);
 await f.open();await f.send({type:'ready'});
 const labels=f.messages.find(m=>m.type==='state').labels;
 assert.equal(labels.enabled,true);assert.match(labels.error,/Ambiguous/);
 await f.send({type:'disableAutomaticLabels'});
 assert.deepEqual(f.writes,[['agentRepositoryLabels',false,1]]);
 assert.equal(f.messages.findLast(m=>m.type==='labels').labels.enabled,false);
 assert.ok(f.messages.some(m=>m.type==='error'&&/Reports are off/.test(m.text)));
});

test('a global edit after preview blocks label changes until refresh',async()=>{
 const f=fixture();await f.open();await f.send({type:'ready'});
 f.values.set('globalText','Edited after preview');
 await f.send({type:'enableAutomaticLabels'});
 assert.ok(f.messages.some(m=>m.type==='error'&&/Global instructions changed/.test(m.text)));
 assert.equal(f.writes.length,0);
 await f.send({type:'disableAutomaticLabels'});
 assert.deepEqual(f.writes,[['agentRepositoryLabels',false,1]]);
});
