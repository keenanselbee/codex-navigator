const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const {EventEmitter}=require('node:events');
test('runtime observer only reads state, distinguishes approval/input and terminal failures', async () => {
 const calls=[],child=new EventEmitter();child.stdout=new EventEmitter();child.stdout.setEncoding=()=>{};child.stderr=new EventEmitter();child.kill=()=>{};
 child.stdin={write(line,callback){
  const m=JSON.parse(line);calls.push(m.method);if(!m.id)return;
  let result={};
  if(m.method==='thread/list')result={data:[
   {id:'running',status:{type:'active',activeFlags:[]}},
   {id:'approval',cwd:process.cwd(),status:{type:'active',activeFlags:['waitingOnApproval']}},
   {id:'input',cwd:'relative',status:{type:'active',activeFlags:['waitingOnUserInput']}},
   {id:'failed',updatedAt:10,status:{type:'idle'}},
   {id:'complete',updatedAt:10,status:{type:'idle'}},
   {id:'unloaded',status:{type:'notLoaded'}}]};
  if(m.method==='thread/turns/list')result={data:[{id:'turn',status:m.params.threadId==='failed'?'failed':'completed',completedAt:10}]};
  queueMicrotask(()=>child.stdout.emit('data',JSON.stringify({id:m.id,result})+'\n'));callback?.();
 }};
 const exports={};vm.runInNewContext(fs.readFileSync(require.resolve('../dist/activity-runtime'),'utf8'),{exports,require:name=>name==='node:child_process'?{spawn:()=>child}:name==='./chat-goals'?require('../dist/chat-goals'):require(name),process,setTimeout,clearTimeout});
 const runtime=new exports.RuntimeActivity('fixture','fixture',()=>{});
 const power=await runtime.read(new Set(['approval','input','running','complete']),true);
 assert.equal(power.get('running').status,'working');
 assert.equal(power.get('approval').status,'waiting');
 assert.equal(power.get('input').status,'waiting');
 assert.equal(power.get('complete').status,'idle');
 assert.equal(calls.includes('thread/turns/list'),false,'power checks skip idle chat history');
 const folders=new Map();
 const result=await runtime.read(new Set(['approval','input','failed','complete','unloaded']),false,folders);
 assert.deepEqual([...folders],[['approval',process.cwd()]]);
 assert.equal(result.get('approval').cwd,undefined);
 assert.equal(result.get('approval').detail,'Waiting for approval');assert.equal(result.get('input').status,'waiting');
 assert.equal(result.get('failed').status,'error');assert.equal(result.get('complete').status,'ready');
 assert.equal(result.get('complete').completedAt,10000);assert.equal(result.has('unloaded'),false);
 assert.ok(calls.every(method=>['initialize','initialized','thread/list','thread/turns/list'].includes(method)));
 runtime.dispose();
});

test('runtime connection failures report bounded classifications without private stderr', async () => {
 const reports=[],child=new EventEmitter();let spawns=0;
 child.stdout=new EventEmitter();child.stdout.setEncoding=()=>{};child.stderr=new EventEmitter();child.kill=()=>{};
 child.stdin={write(){queueMicrotask(()=>{
   child.stderr.emit('data',Buffer.from('Error: failed to connect to socket at PRIVATE-PATH\n(os error 10050)\nSECRET='+ 'x'.repeat(10000)));
   child.emit('exit',1);
 });}};
 const exports={};vm.runInNewContext(fs.readFileSync(require.resolve('../dist/activity-runtime'),'utf8'),{exports,require:name=>name==='node:child_process'?{spawn:()=>{spawns++;return child;}}:name==='./chat-goals'?require('../dist/chat-goals'):require(name),process,setTimeout,clearTimeout});
 const runtime=new exports.RuntimeActivity('fixture','fixture',message=>reports.push(message));
 assert.equal((await runtime.read(new Set(['chat']))).size,0);
 assert.match(reports[0],/Control socket connection failed.*OS error 10050.*Exit code 1/);
 assert.doesNotMatch(reports[0],/PRIVATE-PATH|SECRET/);assert.ok(reports[0].length<300);
 await runtime.read(new Set(['chat']));assert.equal(spawns,1,'failure uses the existing retry backoff');runtime.dispose();
});
