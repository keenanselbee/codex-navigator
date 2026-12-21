'use strict';
const vscode=acquireVsCodeApi();
const $=id=>document.getElementById(id);
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icons={
 clock:'M10 2a8 8 0 1 0 .01 0M10 5v5l4 2', expand:'M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5',
 back:'M13 4l-6 6 6 6', forward:'M7 4l6 6-6 6', play:'M6 4l10 6-10 6Z', pause:'M7 4v12M13 4v12',
 refresh:'M16 8a6.5 6.5 0 1 0 0 5M16 3v5h-5',
 branch:'M5 2v12m0 0a2 2 0 1 0 .1 0M5 12c0-4 10 0 10-6m0 0a2 2 0 1 1 .1 0',
 commit:'M1 10h5m8 0h5M14 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 folder:'M2 4h6l2 2h8v10H2Z',
 copy:'M7 7h10v11H7ZM4 13H2V2h10v2',
 pin:'M7 2h6m-5 0-1 7-3 3v1h12v-1l-3-3-1-7m-2 11v5',
 file:'M4 2h8l4 4v12H4ZM11 2v5h5M7 11h6M7 14h4',
 code:'M7 5l-5 5 5 5m6-10 5 5-5 5M11 3 9 17',
 image:'M2 3h16v14H2ZM2 14l5-5 5 5 3-3 3 3M13 8a1.2 1.2 0 1 1 .1 0',
 chev:'M8 5l5 5-5 5',open:'m5 8 5 5 5-5',add:'M4 10h12M10 4v12',close:'M5 5l10 10M5 15 15 5',
 check:'m3 10 5 5 9-10',
 warn:'M10 2 19 17H1ZM10 7v4M10 14h.01',
 time:'M17.8 10a7.8 7.8 0 1 0-15.6 0 7.8 7.8 0 0 0 15.6 0ZM10 5v5l3 2',
 review:'M1 10s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6ZM13 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z',
 circle:'M17 7a7.7 7.7 0 1 0-5 10.5M17.5 11h.1M15.5 15h.1',
 chat:'M2 3h16v11H9l-5 3v-3H2ZM6 7h8M6 10h4'
};
function ic(n,c=''){return `<svg aria-hidden="true" class="${c}" viewBox="0 0 20 20"><path d="${icons[n]}"/></svg>`}
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=ic(el.dataset.icon);
const money=new Intl.NumberFormat('en-US');
function bytes(n){
 if(n<1024)return n+' B';
 if(n<1048576)return +(n/1024).toFixed(1)+' KiB';
 if(n<1073741824)return +(n/1048576).toFixed(2)+' MiB';
 return +(n/1073741824).toFixed(2)+' GiB';
}
const dateLabel=dt=>dt?new Date(dt).toLocaleDateString(undefined,{month:'short',day:'numeric'}):'—';
const btn=(key,label,style='link')=>`<button type="button" data-act="${esc(key)}" class="${style}">${label}</button>`;
let projects=[],ids=[],recent=[],pins=new Set(),selected='',currentProject,rows=[],recentChanges=[];
const expanded=new Set();
let filesView='recent',pending=new Map(),editedPaths=new Set(),limit=160,scanning=false;
const project=()=>currentProject;
const counts=()=>pending;
const send=(type,args={})=>vscode.postMessage({type,id:selected,...args});
const ordered=()=>ids;
let editNumber=0;
function selectRepo(id){
 if(currentProject?.pasting){flash('Finishing image paste','problem');return}
 if(currentProject?.conflict||currentProject?.tooLarge){
  dismiss();$('storage').scrollIntoView({block:'nearest'});
  return;
 }
 if(currentProject?.saving){
  currentProject.switchTo=id;send('flushNotes');return;
 }
 dismiss();
 send('select',{id});
}
function renderTabs(){
 const visible=new Set([...pins,...recent.slice(0,4),selected]);
 const focused=document.activeElement?.dataset?.repo;
 $('repos').replaceChildren(...[...visible].map(id=>{
  const p=projects[ids.indexOf(id)],tab=document.createElement('button');
  tab.title=p.root;tab.dataset.repo=id;tab.style.setProperty('--repo','var(--'+p.color+')');
  tab.setAttribute('aria-current',String(id===selected));
  tab.innerHTML='<span class="repoMark"></span>'+'<span class="repoName">'+esc(p.name)+'</span>'+(pins.has(id)?ic('pin','sm pinMark'):'');
  tab.onclick=()=>selectRepo(id);
  return tab;
 }));
 fitTabs();
 if(focused&&projects.length)$('repos').querySelector('[aria-current=true]').focus({preventScroll:true});
}
function fitTabs(){
 const tabs=Array.from($('repos').children);
 if(!tabs.length)return;
 tabs.forEach(tab=>tab.hidden=false);
 let room=document.querySelector('.rail').clientWidth-$('all').offsetWidth-8;
 const active=tabs.find(tab=>tab.getAttribute('aria-current')==='true');
 const sizes=tabs.map(tab=>Math.ceil(tab.getBoundingClientRect().width));
 room-=sizes[tabs.indexOf(active)];
 tabs.forEach((tab,i)=>{
  if(tab===active)return;
  tab.hidden=sizes[i]>room;
  if(!tab.hidden)room-=sizes[i];
 });
}
new ResizeObserver(fitTabs).observe(document.querySelector('.rail'));
$('repos').onkeydown=e=>{
 const steps={ArrowLeft:-1,ArrowRight:1,Home:0,End:0};
 if(!Object.hasOwn(steps,e.key))return;
 e.preventDefault();
 const tabs=Array.from($('repos').children).filter(tab=>!tab.hidden),n=tabs.indexOf(e.target);
 const i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(n+steps[e.key]+tabs.length)%tabs.length;
 tabs[i].focus();
};
function listRepos(){
 const q=$('repoFilter').value.trim().toLowerCase();
 const found=ordered().map(id=>projects[ids.indexOf(id)]).filter(p=>p.name.toLowerCase().includes(q));
 $('repoList').innerHTML=found.map(p=>{
  const pinned=pins.has(p.id),label=(pinned?'Unpin ':'Pin ')+p.name;
  const n=p.id===selected?currentProject?.prompts.filter((text,i)=>text.trim()||currentProject.images[i].length).length:0;
  return '<div class="repoPick"><button class="openRepo" title="'+esc(p.root)+'" data-open="'+p.id+'" aria-current="'+(p.id===selected)+'"><span class="repoMark" style="--repo:var(--'+p.color+')"></span>'+esc(p.name)+'<span class="last small dim">'+(n?n+' TODO':'')+'</span></button>'+
  '<button class="pin" data-pin="'+p.id+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" aria-pressed="'+pinned+'">'+ic('pin')+'</button></div>';
 }).join('')||'<p>No matching repos.</p>';
}
$('all').onclick=()=>{
 modal('All repos','<input id="repoFilter" type="search" placeholder="Find a repo" aria-label="Find a repo"><div id="repoList"></div>');
 listRepos();$('repoFilter').oninput=listRepos;$('repoFilter').focus();
 $('repoFilter').onkeydown=e=>{if(e.key==='Enter')$('repoList').querySelector('[data-open]')?.click()};
 $('repoList').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.open){selectRepo(b.dataset.open);return}
  if(b.dataset.pin)send('pin',{id:b.dataset.pin});
 };
};
function modal(title,body){
 pauseHistory();
 $('dtitle').textContent=title;$('dcontent').innerHTML=body;
 if(!$('popup').open)$('popup').showModal();
 $('popup').scrollTop=0;
}
const dismiss=()=>$('popup').close();
$('close').onclick=dismiss;
$('popup').addEventListener('click',e=>{if(e.target===$('popup')&&(e.clientX<$('popup').getBoundingClientRect().left||e.clientX>$('popup').getBoundingClientRect().right||e.clientY<$('popup').getBoundingClientRect().top||e.clientY>$('popup').getBoundingClientRect().bottom))dismiss()});
function reservationReview(id,record){
 return '<p>Reserved by '+esc(record.title||'a local chat')+' since '+esc(new Date(record.started).toLocaleString())+'</p>'+
  btn('clearReservation:'+id+':'+record.generation,'Review reservation','link');
}
function foldersDialog(){
 const p=project();
 if(!p)return;
 const reused=new Set((p.missingReservations||[]).flatMap(r=>r.replaced?[r.replaced.folder]:[]));
 const html=p.states.map((f,i)=>{
  const changed=[...new Set([...f.edits,...f.committed])];
  const summary=f.unavailable?'Unavailable':f.edits.length+' local paths · '+f.committed.length+' paths on this branch';
  return '<div class="block"><div class="row wrap"><strong>'+esc(f.branch||'Detached HEAD')+'</strong><span class="mono dim">'+esc(f.head.slice(0,9))+'</span>'+(f.original?'Original':'Linked')+(f.locked?' · Locked':'')+'</div>'+
   '<p class="mono">'+esc(f.root)+'</p><p>'+summary+'</p><p class="small">'+esc(f.routing)+' · '+
   (f.upstream?esc(f.upstream)+' · '+f.ahead+' ahead · '+f.behind+' behind':'No upstream')+'</p>'+
   '<div class="folderFiles">'+changed.slice(0,100).map(file=>'<div>'+btn('gitFile:'+file,esc(file),'filelink')+'</div>').join('')+'</div>'+
   (f.unavailable||p.reservationError?'':f.reservation?reservationReview(f.id,f.reservation):
    reused.has(f.id)?'<p>Review the previous reservation above.</p>':btn('guide:'+i+':'+f.id,'Use this folder','btn'))+'</div>';
 }).join('');
 const missing=(p.missingReservations||[]).map(r=>'<div class="block">'+
  (r.replaced?'<strong>Work folder path reused</strong><p class="mono">'+esc(r.replaced.root)+'</p>':'<strong>Missing work folder</strong>')+
  reservationReview(r.id,r)+'</div>').join('');
 modal('Work folders','<p>Keep one editing chat per folder. Start at the last commit for independent work, or copy your saved changes into the new folder.</p>'+
  (p.canCreate?'<button class="btn primary" id="create">Start separate work</button>':'')+missing+html+
  (p.stale?'<p>'+p.stale+' stale Git registrations excluded.</p>':'')+
  '<p class="small">Compare branch changes against the original checkout. Review and integrate one task at a time. Closing a chat leaves files in place.</p>');
 if($('create'))$('create').onclick=()=>{dismiss();send('create',{head:p.head})};
}
$('help').onclick=foldersDialog;
$('refresh').onclick=()=>send('refresh');
function past(){
 return [...rows.filter(r=>!['waiting','working'].includes(r.status)),
  ...recentChanges.map(([hash,date,title])=>({hash,title,time:Date.parse(date)}))].sort((a,b)=>b.time-a.time);
}
function eventButton(e){
 const title=e.title||(e.hash?'Commit':'Open chat');
 return '<button class="logitem" data-act="'+(e.hash?'commit:'+esc(e.hash):'chat:'+esc(e.id))+'">'+ic(e.hash?'commit':'chat',e.hash?'green':'blue')+
  '<span class="subject" title="'+esc(title)+'">'+esc(title)+'</span><time>'+dateLabel(e.time)+'</time></button>';
}
$('allHistory').onclick=()=>modal('Activity history','<div id="historyList">'+past().map(eventButton).join('')+'</div>');
function displayActivity(){
 const history=past(),active=rows.filter(r=>['waiting','working'].includes(r.status));
 $('timeline').innerHTML=history.slice(0,4).map(eventButton).join('')||'<div class="quiet">No recent activity</div>';
 $('allHistory').hidden=!history.length;
 $('jobcount').textContent=active.length;
 const p=project(),shared=[...pending].filter(([,v])=>v.length>1);
 const folders=new Map(p.states.filter(f=>!f.unavailable).map(f=>[f.id,f]));
 const seen=new Set();
 let sharedFolder=false,unknown=false;
 $('work').innerHTML=active.map(r=>{
  const folder=r.folder&&folders.get(r.folder);
  if(!folder)unknown=true;
  else if(seen.has(r.folder))sharedFolder=true;
  else seen.add(r.folder);
  const description=folder?(folder.branch||'Detached HEAD')+' · '+(folder.original?'Original':'Linked'):'Folder unverified';
  return '<button class="job" data-act="chat:'+esc(r.id)+'">'+ic(r.status==='waiting'?'time':'circle',r.status==='waiting'?'amber':'blue')+
   '<span class="name">'+esc(r.title||'Open chat')+'<span class="note">'+esc(description)+'</span></span><span class="small dim">'+
   (r.status==='waiting'?'Waiting':'Working')+'</span></button>';
 }).join('') || (p.live===false?'<div class="quiet">Live activity is off. '+btn('setup:','Set up')+'</div>':'<div class="quiet">No active chats reported</div>');
 const warnings=shared.slice(0,3).map(([file,jobs])=>'<div class="notice">'+ic('warn','amber')+'<span class="fill">'+jobs.length+
  ' folders changed <strong class="mono">'+esc(file)+'</strong></span>'+btn('gitFile:'+file,'Review')+'</div>');
 if(sharedFolder||active.length>1&&unknown){
  const message=sharedFolder?'Multiple chats report the same work folder. Coordinate edits before continuing.':'Some chat folders are unverified. Check where each chat is working.';
  warnings.unshift('<div class="notice">'+ic('warn','amber')+'<span class="fill">'+message+'</span>'+btn('folders:','Review folders')+'</div>');
 }
 const reservation=p.states.find(f=>f.root===p.root)?.reservation;
 if(p.reservationError)warnings.push('<div class="notice">Could not read folder reservations. Check before editing.</div>');
 if(p.missingReservations?.length)warnings.push('<div class="notice">'+
  (p.missingReservations.some(r=>r.replaced)?'A previous checkout still has a reservation. ':'Missing work folder with a reservation. ')+
  btn('folders:','Review folders')+'</div>');
 if(reservation){
  warnings.push('<div class="row wrap"><span class="small">Folder reserved by '+esc(reservation.title||'a local chat')+'</span>'+
   btn('folders:','Review folders','link')+(p.canCreate?btn('prepare:'+esc(reservation.generation),'Prepare separate folder','link'):'')+'</div>');
 }else if(p.suggest&&active.length&&p.canCreate&&(sharedFolder||unknown||active.length===1)){
  warnings.push('<div class="row wrap">'+btn('separate:','Start separate work','link')+'<span class="small dim">Create a folder for a new chat</span></div>');
 }
 if(p.omitted||p.states.some(f=>f.unavailable))warnings.push('<div class="notice">Some folders were not inspected. Check Git before integrating.</div>');
 $('overlap').innerHTML=warnings.join('');
 $('report').innerHTML=btn('pending:',pending.size+(pending.size===1?' pending path':' pending paths'),'link')+btn('folders:',p.states.length===1?'1 work folder':p.states.length+' work folders','link')+
  (shared.length>3?btn('folders:',(shared.length-3)+' more overlaps','link'):'')+
  (p.states.some(f=>f.ahead)?'<span class="amber">Unpushed commits</span>':'');
}
let messageTimer;
function flash(text='',type=''){
 clearTimeout(messageTimer);
 $('feedback').textContent=text;$('feedback').className='last '+type;
 if(text)messageTimer=setTimeout(()=>flash(),2100);
}
function persist(){
 const p=project();
 if(!p||p.conflict)return;
 p.switchTo=undefined;
 p.tooLarge=JSON.stringify(p.prompts).length>256000;
 if(p.tooLarge){
  $('storage').textContent='Draft too large. Shorten your notes to resume saving, or copy them before closing.';
  return;
 }
 $('storage').textContent='';
 const previous=p.saving;
 p.saving=++editNumber;
 send('notes',{key:p.key,revision:p.revision,notes:p.prompts,edit:p.saving,previous,...imageDraft(p)});
}
function focusPrompt(i){
 const field=$('todos').querySelectorAll('textarea')[i];
 if(!field)return;
 field.focus({preventScroll:true});
 field.scrollIntoView({block:'nearest'});
}
async function copyPrompt(box,button){
 const text=box.value;
 let copied=false;
 try{await navigator.clipboard.writeText(text);copied=true}catch{
  if(!box.isConnected)return;
  box.focus();box.select();
  try{copied=document.execCommand('copy')}catch{}
 }
 if(!box.isConnected)return;
 if(!copied){flash('Selected. Press Ctrl+C to copy.','problem');return}
 copiedFeedback(button);
}
function copiedFeedback(button){
 flash('Copied','ok');button.classList.add('copied');button.innerHTML=ic('check');
 setTimeout(()=>{button.classList.remove('copied');button.innerHTML=ic('copy')},1500);
}
function removePrompt(index){
 const p=project(),list=p.prompts,target=list[index],pictures=p.images[index],count=pictures.length;
 const remove=()=>{
  if(project()!==p||p.prompts!==list||list[index]!==target||p.images[index]!==pictures||pictures.length!==count){
   flash('Notes changed. Check the list and try again.','problem');return;
  }
  releaseImages(p.images.splice(index,1));p.prompts.splice(index,1);
  if(!p.prompts.length){p.prompts.push('');p.images.push([])}
  renderPrompts();persist();focusPrompt(Math.min(index,p.prompts.length-1));
 };
 if(!target&&!count){remove();return}
 modal(count?'Remove note and its images?':'Remove note?', '<div class="row"><button class="btn" id="cancel">Cancel</button><button class="btn last" id="deletePrompt">Remove</button></div>');
 $('cancel').onclick=dismiss;$('cancel').focus();
 $('deletePrompt').onclick=()=>{dismiss();remove()};
}
function renderPrompts(){
 const p=project();
 $('todos').replaceChildren(...p.prompts.map((text,i)=>{
  const entry=document.createElement('div');
  entry.className='prompt';
  entry.innerHTML='<textarea aria-label="Note '+(i+1)+'" rows="3" placeholder="Add a note or paste an image…" autocomplete="off" spellcheck="false"></textarea><div class="tools"><button title="Copy text" aria-label="Copy note '+(i+1)+'">'+ic('copy')+'</button><button title="Remove note" aria-label="Remove note '+(i+1)+'">'+ic('close')+'</button></div>';
  const attachments=document.createElement('div');
  attachments.className='attachments';entry.append(attachments);
  const group=p.images[i],box=entry.querySelector('textarea'),[copy,remove]=entry.querySelectorAll('button');
  const controls=()=>{copy.disabled=!box.value;remove.hidden=p.prompts.length===1&&!box.value&&!group.length};
  box.value=text;controls();
  box.onpaste=event=>pasteImages(event,p,group);
  box.oninput=()=>{p.prompts[i]=box.value;controls();persist()};
  copy.onclick=()=>copyPrompt(box,copy);
  remove.onclick=()=>removePrompt(i);
  return entry;
 }));
 for(const group of p.images)if(group.length)renderImages(p,group);
}
function appendPrompt(text=''){
 const p=project();
 if(p.prompts.length>=200){flash('200 notes maximum','problem');return}
 if(text&&p.prompts.at(-1)===''&&!p.images.at(-1).length)p.prompts[p.prompts.length-1]=text;
 else{p.prompts.push(text);p.images.push([])}
 renderPrompts();persist();focusPrompt(p.prompts.length-1);
}
$('add').onclick=()=>appendPrompt();
$('jump').onclick=()=>focusPrompt(0);

let scanFailure=false;
function scanState(){
 const disk=project()?.disk,button=$('scan');
 const days=disk?Math.max(0,(Date.now()-disk.at)/86400000):0;
 const elapsed=days<1?'less than a day ago':Math.floor(days)+(days<2?' day ago':' days ago');
 const skipped=disk?.skipped?money.format(disk.skipped)+' skipped':'';
 const label=scanning?'Scanning. Cancel scan':disk?'Refresh on disk. Last scan '+new Date(disk.at).toLocaleString()+
  ' ('+elapsed+'). Includes ignored files. '+skipped:'Calculate on disk, including ignored files';
 button.setAttribute('aria-label',button.title=label.trim());
 const t=Math.max(0,Math.min(3,(days-1)/2)),i=Math.min(2,Math.floor(t));
 const colors=['var(--green)','var(--amber)','var(--peach)','var(--rose)'];
 button.style.color=scanning||!disk?'':'color-mix(in srgb,'+colors[i]+' '+Math.round(100*(1-t+i))+'%,'+colors[i+1]+')';
 button.innerHTML=ic('refresh')+ic('close');
 button.classList.toggle('running',scanning);
 $('calculate').hidden=!!disk;
 $('calculate').textContent=scanning?'Cancel scan':'Calculate on disk';
 $('age').textContent=scanFailure?'Could not read files. Check folder access and retry.':skipped;
 $('age').hidden=!skipped&&!scanFailure;
}
$('scan').onpointerenter=$('scan').onfocus=()=>{if(!scanning)scanState()};
$('scan').onclick=()=>{
 scanFailure=false;
 if(scanning)enterDisk=false;
 send(scanning?'cancel':'scan');
 scanning=!scanning;scanState();
};
$('calculate').onclick=()=>{enterDisk=!scanning;$('scan').onclick()};
function receiveDisk(stats,files){
 const p=project();
 p.disk=stats;p.diskModel=createDiskModel(stats,files);
 scanFailure=false;
 if(enterDisk)setSource('disk');
 if(onDisk()){
  resetPathFilters();filterGroup='';expanded.clear();collapsedMatches.clear();limit=160;
 }
 enterDisk=false;mapSizes();scanState();
 if(onDisk())renderFiles();
}
function problem(text){
 if(document.body?.classList.contains('filesFull'))$('expandFiles').click();
 $('problem').hidden=false;
 $('problem').textContent=text;
 $('help').disabled=$('jump').disabled=true;
}
function loadProject(data){
 const fresh=currentProject?.key!==data.key;
 const newRoot=!fresh&&currentProject.root!==data.root;
 if(data.overviewUnavailable===false&&!data.files&&(fresh||currentProject.head!==data.head||currentProject.overviewUnavailable)){
  send('refresh');return;
 }
 if(fresh){
  source='tracked';priorDisk='treemap';enterDisk=false;
  releaseImages(currentProject?.images);
  currentProject={key:data.key,prompts:data.notes,revision:data.revision};
  loadImages(currentProject,data.images);
  rows=[];expanded.clear();collapsedMatches.clear();filterGroup='';openLegends.clear();filesView=validFileView(data.fileView);limit=160;
  $('storage').textContent='';$('search').value='';scanning=false;
  for(const id of ['desk','activity','past','running','files','results'])$(id).scrollTop=0;
  renderPrompts();
 }
 const p=project();
 if(!fresh&&!p.saving&&!p.pasting&&!p.conflict&&!p.tooLarge&&p.revision<data.revision&&!$('todos').contains(document.activeElement)){
  p.prompts=data.notes;p.revision=data.revision;loadImages(p,data.images);renderPrompts();
 }
 const changed=fresh||p.head!==data.head||p.overviewUnavailable!==data.overviewUnavailable;
 // An oversized scan is panel-only. Do not replace it with an older cache on a Git refresh.
 if(newRoot){
  if($('popup').open)dismiss();
  setSource('tracked');p.disk=p.diskModel=undefined;
 }
 const disk=!newRoot&&p.disk&&(!data.disk||p.disk.at>data.disk.at)?p.disk:data.disk;
 const diskChanged=newRoot||p.disk?.at!==disk?.at;
 if(diskChanged){
  p.diskModel=onDisk()?createDiskModel(disk):undefined;
  if(onDisk()){resetPathFilters();filterGroup='';expanded.clear()}
 }
 p.missingReservations=data.missingReservations;
 p.root=data.root;p.states=data.states;p.reservationError=data.reservationError;p.head=data.head;p.stale=data.stale;p.omitted=data.omitted;
 p.canCreate=data.canCreate;p.disk=disk;p.overviewUnavailable=data.overviewUnavailable;
 if(changed){
  if($('popup').open)dismiss();
  if(data.overviewUnavailable&&document.body?.classList.contains('filesFull'))$('expandFiles').click();
  p.model=createFileModel(data.files||[],data.history||[]);
  recentChanges=p.model.history;
  resetExplorer(fresh);
  $('fileProblem').hidden=!data.overviewUnavailable;
  $('files').hidden=!!data.overviewUnavailable;
 }
 const previousPending=pending,previousEdits=editedPaths;
 pending=pendingPaths(data.states);
 editedPaths=new Set(data.states.flatMap(s=>s.edits));
 const active=data.states.find(f=>f.root===data.root);
 $('branchName').textContent=(active?.branch||'Detached')+' · '+(data.head.slice(0,7)||'No commits');
 $('problem').hidden=true;
 $('help').disabled=$('jump').disabled=false;
 if(fresh||newRoot||diskChanged)scanFailure=false;
 scanning=!!data.scanning;
 displayActivity();scanState();
 if(changed||diskChanged)mapSizes();
 if(changed||newRoot||diskChanged&&onDisk()||filesView==='active'||!samePending(previousPending,pending)||previousEdits.size!==editedPaths.size||
   [...editedPaths].some(path=>!previousEdits.has(path)))renderFiles();
}
function saveResult(data){
 const p=project();
 if(!p||p.key!==data.key)return;
 for(const image of p.images.flat())if(image.sent===data.edit){
  if(data.saved)delete image.bytes;
  delete image.sent;
 }
 if(!p.saving||p.saving!==data.edit)return;
 p.saving=undefined;
 if(!data.saved){
  p.conflict=true;p.switchTo=undefined;
  flash('Save stopped. Check your draft.','problem');
  $('storage').textContent=data.retryable?'Save failed. Keep this draft open and try again. ':'Another window saved newer notes. Copy your draft before reloading. ';
  if(data.retryable){
   const retry=document.createElement('button');
   retry.textContent='Retry save';retry.className='link';
   retry.onclick=()=>{p.conflict=false;persist()};
   $('storage').append(retry);
  }
  const reload=document.createElement('button');
  reload.textContent='Reload saved notes';reload.className='link';
  reload.onclick=()=>modal('Discard this local draft?',btn('reload:','Reload saved notes','btn'));
  $('storage').append(reload);
  return;
 }
 p.revision=data.revision+1;
 if(p.tooLarge)return;
 $('storage').textContent='';flash('Saved');
 if(p.switchTo){
  const target=p.switchTo;p.switchTo=undefined;
  selectRepo(target);
 }
}
window.addEventListener('message',({data})=>{
 if(data.type==='problem'){problem(data.text);return}
 if(data.type==='tabs'){
  projects=data.projects;
  projects.forEach(p=>p.color=['green','amber','blue','violet','aqua','rose'][parseInt(p.id.slice(0,4),16)%6]);
  ids=recent=projects.map(p=>p.id);pins=new Set(projects.filter(p=>p.pinned).map(p=>p.id));
  if(data.id!==selected){pauseHistory();dismiss();problem('Reading repository…')}
  selected=data.id;
  $('repos').replaceChildren();
  if(!selected){problem('Open a local Git repository to get started.');return}
  renderTabs();
  if($('repoList'))listRepos();
  return;
 }
 if(!selected||selected!==data.id)return;
 if(data.type==='data')loadProject(data);
 if(data.type==='history'||data.type==='diskFolder')explorerResult(data);
 if(data.type==='activity'&&project()){rows=data.rows;project().suggest=data.suggest;project().live=data.live;displayActivity()}
 if(data.type==='noteImage')receiveImage(data);
 if(data.type==='saved')saveResult(data);
 if(data.type==='disk'&&project())receiveDisk(data.stats,data.files);
 if(data.type==='scanEnd'&&project()){scanning=false;enterDisk=false;scanState()}
 if(data.type==='scanError'&&project()){
  scanning=false;enterDisk=false;scanFailure=true;scanState();
 }
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');
 if(!b)return;
 const [op,...tail]=b.dataset.act.split(':'),k=tail.join(':');
 if(op==='chat'){dismiss();send('chat',{chat:k})}
 if(op==='folders')foldersDialog();
 if(op==='setup')send('setup');
 if(op==='separate'&&project()?.canCreate)send('create',{head:project().head});
 if(op==='prepare'&&project()?.canCreate)send('prepare',{head:project().head,generation:k});
 if(op==='clearReservation'){dismiss();send('clearReservation',{folder:tail[0],generation:tail[1]})}
 if(op==='guide'){dismiss();send('guide',{index:Number(tail[0]),folder:tail[1]})}
 if(op==='file')showFile(k);
 if(op==='gitFile')showFile(k,false);
 if(op==='pending'){setSource('tracked');resetPathFilters();filterGroup='';$('search').value='';chooseView('active');mapSizes()}
 if(op==='locate')locate(k);
 if(op==='reload'){dismiss();releaseImages(currentProject?.images);currentProject=undefined;problem('Reloading…');send('refresh')}
 if(op==='more'){limit+=200;renderFiles()}
 if(op==='todo'){dismiss();appendPrompt('Review '+k)}
 if(op==='dir'){
  const toggled=$('search').value.trim()?collapsedMatches:expanded;
  toggled.has(k)?toggled.delete(k):toggled.add(k);
  renderFiles();
  [...$('results').querySelectorAll('button')].find(el=>el.dataset.act===b.dataset.act)?.focus({preventScroll:true});
 }
 if(op==='commit'){
  const item=recentChanges.find(c=>c[0]===k)||fileHistory().find(c=>c[0]===k);
  if(item)modal(item[2],'<p class="mono">'+esc(k)+' · '+dateLabel(item[1])+'</p>'+
   item[3].slice(0,200).map(f=>'<div>'+btn('gitFile:'+f,esc(f),'filelink')+'</div>').join(''));
 }
});
problem('Reading repositories…');
