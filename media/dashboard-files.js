'use strict';
const onDisk=()=>source==='disk';
const hasHistory=()=>!onDisk()&&fileHistory().length>0&&filesView!=='active';
const collapsedMatches=new Set(),diskColors=new Map();
const viewButtons=Array.from(document.querySelectorAll('[data-view]'));
const viewPicker=$('viewPicker'),gallery=$('viewGallery');
let source='tracked',priorTracked='recent',priorDisk='treemap',useActivity=false,enterDisk=false;
const chartWeight=()=>useActivity&&!onDisk()?'hits':metric==='count'?'count':'bytes';
const viewNames={recent:'Recent',active:'Pending',tree:'Folders',size:'Largest',flow:'Flow',compact:'Compact',matrix:'Matrix',structure:'Structure',treemap:'Treemap',skyline:'Skyline',sunburst:'Sunburst'};
const viewSections=[['Files',['recent','active','tree','size']],['Tree views',['flow','compact','matrix','structure']],['Visualisations',['treemap','skyline','sunburst']]];
const diskViews=['tree','size','structure','treemap','skyline','sunburst'];
const viewTips={recent:'Files ordered by their last commit',active:'Local and branch changes across work folders',tree:'Expand folders to see their contents',size:'Files ordered by size',flow:'Preview active files inside each folder',compact:'Compare the mix of recent and older changes',matrix:'See which folders changed in each commit',structure:'Follow branches of the directory tree',treemap:'Compare folders by area',skyline:'Compare groups of files by height',sunburst:'Explore two folder levels as rings'};
Object.assign(icons,{recent:icons.clock,active:'M4 3v14m12-14v14M8 6h4m-2-2v4m-2 6h4',tree:icons.folder,size:'M3 4h14M3 10h10m-10 6h6',flow:'M3 3v12h4M3 7h4m3 0h7m-7 8h5',compact:'M3 4h14M3 8h14M3 12h14M3 16h14',matrix:'M2 3h16v14H2ZM2 10h16M7 3v14m6-14v14',structure:'M7 2h6v4H7ZM2 14h6v4H2Zm10 0h6v4h-6ZM10 6v4M5 14v-4h10v4',treemap:'M2 3h16v14H2ZM11 3v14m0-7h7',skyline:'M3 17V9m4 8V3m4 14v-6m4 6V6m3 11H2',sunburst:'M10 2a8 8 0 1 1-.001 0M10 6a4 4 0 1 1-.001 0M10 2v4M2 10h4m8 0h4m-8 4v4'});
function viewPreview(view){
 const colors=['var(--blue)','var(--aqua)','var(--green)','var(--amber)','var(--violet)','var(--muted)'];
 const rect=(x,y,w,h,c,opacity=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1" stroke="none" fill="'+colors[c]+'" opacity="'+opacity+'"/>';
 let content='';
 if(view==='skyline')content=[11,18,8,5,22,15,25,10,6,15,9].map((h,i)=>rect(i*5+3,27-h,3.6,h,[0,0,4,5,1,2,2,0,5,3,3][i])).join('');
 else if(view==='treemap')content=rect(4,3,21,24,0)+rect(27,3,13,12,4)+rect(42,3,15,12,2)+rect(27,17,30,10,3);
 else if(view==='sunburst')content=[0,1,2,4,3].map((c,i)=>'<circle cx="31" cy="15" r="9" fill="none" stroke-width="6.6" stroke-linecap="butt" stroke="'+colors[c]+'" stroke-dasharray="10.5 56.55" stroke-dashoffset="'+(-i*11.31)+'"/>').join('');
 else if(view==='structure')content='<path d="M14 15H25V5H40M25 15H40M25 15V25H40" stroke="var(--muted)" fill="none"/>'+rect(2,12,15,6,4)+[0,1,2].map(i=>rect(38,2+i*10,21,6,i)).join('');
 else if(view==='matrix')content=Array.from({length:32},(_,i)=>rect(4+7*(i%8),4+Math.floor(i/8)*6,5.5,4.5,i%3,(i*13%7)<3?1:.17)).join('');
 else if(view==='compact')content=Array.from({length:5},(_,i)=>rect(3,3+5*i,[31,29,26,34,28][i],2.3,5)+rect(40,3+5*i,7,2.3,0)+rect(48,3+5*i,4,2.3,i)+rect(53,3+5*i,6,2.3,2)).join('');
 else if(view==='tree'||view==='flow')content=[0,1,2,3].map(i=>{const off=i===0||i===3?4:14;return rect(off,i*6+4,6,4.5,off===4?3:0)+rect(off+9,i*6+5,view==='tree'?28:20,2.5,5,.85)+(view==='flow'?rect(47,i*6+4,10,4,i%3):'')}).join('');
 else content=[0,1,2,3].map(i=>rect(4,i*6+4,4,4,view==='active'?[3,3,5,2][i]:0)+rect(11,i*6+5,view==='size'?[46,36,21,13][i]:[26,20,28,24][i],2.8,view==='size'?0:5,.9)+(view==='size'?'':rect(44,i*6+4,[14,10,13,8][i],4,view==='active'?[3,3,5,2][i]:[2,1,0,4][i]))).join('');
 return '<svg class="mini" aria-hidden="true" viewBox="0 0 62 30">'+content+'</svg>'
}

function validFileView(view){
 return Object.hasOwn(viewNames,view)?view:'recent';
}
function pickFileView(view){
 if(!project()?.model||onDisk()&&!diskViews.includes(view))return;
 chooseView(validFileView(view));
 if(!onDisk())send('fileView',{key:project().key,view:filesView});
 if($('filebar').getBoundingClientRect().top<document.querySelector('header').offsetHeight+4)$('files').scrollIntoView({block:'start'});
}
for(const b of viewButtons)b.onclick=()=>pickFileView(b.dataset.view);
function viewControls(){
 const quick=onDisk()?['tree','size','treemap','skyline']:viewSections[0][1];
 viewButtons.forEach((b,i)=>{
  b.dataset.view=quick[i];b.textContent=viewNames[quick[i]];b.title=viewTips[quick[i]];
  b.setAttribute('aria-pressed',quick[i]===filesView);
 });
 viewPicker.value=filesView;
 viewPicker.classList.toggle('quick',quick.includes(filesView));
 viewPicker.innerHTML=ic(filesView)+'<span class="allViews">All views</span><span class="viewName">'+viewNames[filesView]+'</span>'+ic('open');
 viewPicker.setAttribute('aria-label','Choose a file view. Current view '+viewNames[filesView]);
}
function galleryContent(){
 const sections=onDisk()?[['Files',['tree','size','structure']],viewSections[2]]:viewSections;
 return sections.map(([title,views])=>'<h3>'+title+'</h3><div class="viewChoices">'+views.map(view=>
  '<button data-choice="'+view+'" title="'+viewTips[view]+'" aria-pressed="'+(filesView===view)+'">'+
  viewPreview(view)+viewNames[view]+(filesView===view?ic('check','ok'):'')+'</button>').join('')+'</div>').join('');
}
function placeGallery(){
 if(!gallery.matches(':popover-open'))return;
 const r=viewPicker.getBoundingClientRect(),style=gallery.style;
 style.maxHeight=Math.max(60,innerHeight-14)+'px';
 const h=gallery.offsetHeight,above=r.top-12,below=innerHeight-r.bottom-12;
 style.left=Math.max(7,Math.min(innerWidth-7-gallery.offsetWidth,r.left-12))+'px';
 style.top=Math.max(7,Math.min(innerHeight-h-7,below<h&&above>=h?r.top-5-h:r.bottom+5))+'px';
}
gallery.addEventListener('beforetoggle',e=>{
 viewPicker.setAttribute('aria-expanded',e.newState==='open');
 if(e.newState==='open')gallery.innerHTML=galleryContent();
});
gallery.addEventListener('toggle',e=>{
 if(e.newState==='open'){
  placeGallery();
  gallery.querySelector('[aria-pressed=true]')?.focus();
 }
});
gallery.onclick=e=>{
 const button=e.target.closest('[data-choice]');
 if(!button)return;
 gallery.hidePopover();viewPicker.focus({preventScroll:true});pickFileView(button.dataset.choice);
};
gallery.onkeydown=e=>{
 const buttons=[...gallery.querySelectorAll('button')],i=buttons.indexOf(e.target);
 if(i<0)return;
 const row=buttons[i].parentElement,other=e.key==='ArrowUp'?row.previousElementSibling?.previousElementSibling:row.nextElementSibling?.nextElementSibling;
 let next;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')next=buttons[(i+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length];
 else if(e.key==='Home'||e.key==='End')next=buttons.at(e.key==='Home'?0:-1);
 else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  const group=other||buttons.at(e.key==='ArrowUp'?-1:0).parentElement;
  next=group.children[Math.min(group.children.length-1,[...row.children].indexOf(buttons[i]))];
 }else return;
 e.preventDefault();next.focus();
};
window.addEventListener('resize',placeGallery);
$('files').addEventListener('scroll',()=>{if(gallery.matches(':popover-open'))gallery.hidePopover()});
function trace(path){
 if(!hasHistory())return '';
 const n=visibleHistory().length,hits=positionHits(path);
 const label=hits.length+' of the last '+n+' commits, latest on the right';
 const count=Math.min(12,n),bits=Array(count).fill('');
 for(const i of hits)bits[Math.floor((i-Math.max(step,0))*count/n)]='hit';
 return '<span class="traces" aria-label="'+label+'" title="'+label+'">'+bits.reverse().map(hit=>'<i class="'+hit+'"></i>').join('')+'</span>';
}
function changeList(key){
 const history=positionHits(key).map(i=>fileHistory()[i]);
 if(!history.length)return '';
 return '<h3>Selected history</h3><ul class="recents">'+history.map(([id,date,subject])=>'<li><time>'+dateLabel(date)+'</time>'+btn('commit:'+id,esc(subject))+'</li>').join('')+'</ul>';
}
function showFile(key,disk=onDisk()){
 if(disk){
  const f=project().diskModel.index.get(key);
  if(!f)return;
  modal(key,'<p>'+bytes(f[1])+' on disk</p><div class="row wrap">'+
   (f.summary?'':btn('copyFile:'+key,'Copy path','btn'))+btn('disk:'+parentOf(key),'Explore on disk','btn')+'</div>');
  return;
 }
 const item=project().model.index.get(key),owners=inPast()?[]:counts().get(key)||[];
 const details=owners.map(f=>'<div class="block"><strong>'+esc(f.branch||'Detached HEAD')+'</strong><p class="mono">'+esc(f.root)+'</p><p>'+(f.edits.includes(key)?'Local change':'Committed on this branch')+'</p></div>').join('');
 modal(key,(item?'<p>'+bytes(item[1])+' tracked</p>':'')+
  (owners.length>1?'<p class="amber">Same path in separate folders. Check the changes before integrating.</p>':'')+
  details+changeList(key)+'<div class="row wrap">'+
  (item||owners.some(f=>f.root===project().root&&f.edits.includes(key))?btn('inspect:'+key,'Open file','btn'):'')+
  (item&&owners.some(f=>f.root===project().root&&f.edits.includes(key))?btn('diff:'+key,'Compare with HEAD','btn'):'')+
  btn('copyFile:'+key,'Copy path','btn')+(item?btn('locate:'+key,'Show in folders','btn'):'')+btn('todo:'+key,'Add to TODO','btn')+'</div>');
}
function fileIcon(name){
 const [type,color]=typeFor(name);
 return ic(type==='Images'?'image':type==='Code'?'code':'file',color);
}
function fileRow(f,level,max,tree=false,open=false){
 const [path,n,,,count]=f,children=count!==undefined;
 const name=path.replace(/\/$/,'').split('/').pop(),parent=path.includes('/')?path.slice(0,path.lastIndexOf('/')):'';
 const contents=children?ic(open?'open':'chev','sm dim')+ic('folder','amber')+`<span class="dir">${esc(name)}</span><span class="tiny dim">${count}</span>`:fileIcon(name)+`<span class="filepath"><span class="filename">${esc(name)}</span>${!tree&&parent?`<span class="tiny dim">${esc(parent)}/</span>`:''}</span>`;
 const related=filesView==='active'?counts().get(path):null;
 const status=activityFor(path);
 const latest=fileHistory()[status.last],date=latest?.[1]||'',short=latest?.[0]||'';
 const info='<span class="date" style="color:'+status.ink+'">'+(onDisk()?esc(status.label):related?related.length+' folder'+(related.length===1?'':'s'):
  status.pending?status.label:dateLabel(date)+(short?'<span class="mono brief">'+esc(short)+'</span>':''))+'</span>';
 const bar=100*Math.log2(1+n/1024)/Math.log2(1+max/1024);
 return `<button class="file" style="--level:${level};--ink:${status.ink}" title="${esc(path+' / '+status.label)}" data-act="${children?'dir':'file'}:${esc(path)}" ${children?'aria-expanded="'+open+'"':''}><span class="path">${contents}</span>${filesView==='compact'&&children&&hasHistory()?compactTicks(f[5]):trace(path)}${info}
 <span class="bytes"><span class="sizebar"><b style="width:${bar}%"></b></span>${(n===null?'—':bytes(n))}</span></button>`;
}
const fileCount=n=>money.format(n)+(n===1?' file':' files');
const sumBytes=rows=>rows.reduce((n,f)=>n+f[1],0);
const metricButtons=Array.from(document.querySelectorAll('[data-metric]'));
const summaryScopes=['tracked','disk'];
const scopes={tracked:'Tracked',disk:'On disk'};
let metric='size',filterGroup='',openLegends=new Set();
const scopeTotals={tracked:'total',disk:'diskTotal'};
const groupsByScope={tracked:'legend',disk:'diskLegend'};
const stripIds={tracked:'strip',disk:'diskStrip'};
const zero=()=>({size:0,count:0});
const inc=(group,n,count)=>{group.size+=n;group.count+=count};
function inventory(){
 const p=project(),items=p.model.files.map(([name,size])=>({
  folder:category(name,'folder'),ext:category(name,'ext'),type:category(name,'type'),
  tracked:{size,count:1},disk:zero()
 }));
 for(const tuple of p.disk?.groups||[]){
  const {folder,ext,type,count,size}=diskCategory(tuple);
  items.push({folder,ext,type,tracked:zero(),disk:{count,size}});
 }
 return items;
}
const hueList=['var(--violet)','var(--blue)','var(--green)','var(--amber)','var(--aqua)','light-dark(#b34362,#e796aa)','light-dark(#907210,#d2ca78)','light-dark(#117981,#71d6bd)','light-dark(#b4572e,#f0a375)','light-dark(#7650a1,#b6ace0)','light-dark(#687383,#abbacc)'];
function compareBy(by,items){
 const groups=new Map(),total={name:'All files',tracked:zero(),disk:zero()};
 for(const item of items){
  const name=item[by];
  if(!groups.has(name))groups.set(name,{name,tracked:zero(),disk:zero()});
  for(const scope of summaryScopes){
   const stat=item[scope];
   inc(groups.get(name)[scope],stat.size,stat.count);
   inc(total[scope],stat.size,stat.count);
  }
 }
 const rows=Array.from(groups.values()).sort((a,b)=>b.tracked.size-a.tracked.size||b.disk.size-a.disk.size||a.name.localeCompare(b.name));
 rows.forEach((g,i)=>{
  const type=by==='type'&&types.find(t=>t[0]===g.name);
  g.hue=type?'var(--'+type[1]+')':hueList[i%hueList.length];
 });
 return {total,rows};
}
const summaryName={folder:'Folder',type:'File type',ext:'Extension'};
function statistic({size,count}){
 return '<span title="'+money.format(size)+' bytes">'+(count?bytes(size)+'<span class="dim">'+fileCount(count)+'</span>':'—')+'</span>';
}
function comparison(scope,categoryName){
 const by=$('groupBy').value,p=project(),data=inventory();
 const items=categoryName?data.filter(row=>row[by]===categoryName):data;
 const nested=categoryName?(by==='folder'?'type':'folder'):by;
 const {total,rows}=compareBy(nested,items);
 rows.sort((a,b)=>b[scope][metric]-a[scope][metric]||a.name.localeCompare(b.name));
 const line=g=>'<div class="statLine"><span>'+(g.hue?'<span class="dot" style="--swatch:'+g.hue+'"></span>':'')+esc(g.name)+'</span>'+statistic(g.tracked)+statistic(g.disk)+'</div>';
 const text=p.disk?'On disk includes ignored files and excludes Git metadata and links.':'Calculate the disk total to compare it with tracked files.';
 const filter=categoryName&&total.tracked.count?'<button id="showTracked" class="btn">Show tracked files</button>':'';
 modal(categoryName||'Repository files','<div class="compareStats"><div class="statLine head"><span>'+summaryName[nested]+'</span><span>Tracked</span><span>On disk</span></div>'+line({...total,name:'Total'})+rows.map(line).join('')+'<p>'+text+'</p>'+filter+
  (scope==='disk'?btn('disk:'+(categoryName&&by==='folder'&&categoryName.endsWith('/')?categoryName:''),'Explore on disk','btn'):'')+'</div>');
 if(filter)$('showTracked').onclick=()=>{dismiss();setSource('tracked');resetPathFilters();filterGroup=categoryName;$('search').value='';chooseView('recent');mapSizes();applyFilters()};
}
for(const b of document.querySelectorAll('[data-summary]'))b.onclick=()=>comparison(b.dataset.summary,filterGroup);
function setSource(next){
 enterDisk=false;
 if(source===next)return;
 if(gallery.matches(':popover-open'))gallery.hidePopover();
 if(next==='disk'){
  priorTracked=filesView;
  if(!diskViews.includes(filesView))filesView=priorDisk;
  project().diskModel??=createDiskModel(project().disk);
 }else{
  priorDisk=filesView;
  if(!diskViews.includes(priorTracked))filesView=priorTracked;
 }
 source=next;useActivity=false;filterGroup='';
 $('filesNotice').hidden=true;
 if(historyRequest){historyRequest=0;$('fileRange').value='12'}
 resetPathFilters();expanded.clear();collapsedMatches.clear();limit=160;
 $('search').value='';$('fileSort').value='default';
}
function selectSource(next,group=''){
 if(next==='disk'&&!project().disk){
  enterDisk=true;
  if(!scanning)$('scan').onclick();
  return;
 }
 setSource(next);
 if(group){
  filterGroup=filterGroup===group?'':group;
  resetPathFilters();expanded.clear();
 }
 mapSizes();applyFilters();
}
for(const row of document.querySelectorAll('[data-source]')){
 row.onclick=e=>{
  if(!e.target.closest('button')||e.target.closest('.scopeName'))selectSource(row.dataset.source);
 };
}
function highlightGroup(name){
 for(const node of $('distribution').querySelectorAll('[data-group]'))node.classList.toggle('pointed',name!==null&&node.dataset.group===name);
 for(const element of $('distribution').querySelectorAll('.strip,.legend'))element.classList.toggle('peek',name!==null&&Array.from(element.children).some(el=>el.dataset.group===name));
}
function mapSizes(){
 const by=$('groupBy').value,{rows,total}=compareBy(by,inventory());
 diskColors.clear();
 for(const g of rows)if(g.disk.count)diskColors.set(g.name,g.hue);
 $('useDisk').setAttribute('aria-pressed',onDisk());
 $('useTracked').setAttribute('aria-pressed',!onDisk());
 metricButtons.forEach(b=>b.setAttribute('aria-pressed',String(metric===b.dataset.metric)));
 for(const scope of summaryScopes){
  const tracked=scope==='tracked',head=$(scopeTotals[scope]),bar=$(stripIds[scope]),legend=$(groupsByScope[scope]);
  const parts=rows.filter(g=>g[scope].count>0).sort((a,b)=>b[scope][metric]-a[scope][metric]||b[scope].size-a[scope].size);
  const stat=total[scope],selected=source===scope;
  bar.hidden=!tracked&&!project().disk;
  head.disabled=bar.hidden;
  if(!tracked&&!project().disk){
   head.textContent='—';head.title='Calculate on disk';head.setAttribute('aria-label',head.title);
   legend.replaceChildren();bar.replaceChildren();continue;
  }
  head.innerHTML='<span class="units">'+fileCount(stat.count)+'</span><span class="bytesTotal">'+bytes(stat.size)+'</span>';
  head.title=(tracked?project().head:'Working files including ignored files, excluding .git and links')+' · '+money.format(stat.size)+' bytes';
  head.setAttribute('aria-label',scopes[scope]+' · '+fileCount(stat.count)+' · '+bytes(stat.size)+' · Compare');
  bar.setAttribute('aria-label',scopes[scope]+(metric==='size'?' by size':' by count'));
  bar.classList.toggle('filtering',selected&&!!filterGroup);
  bar.replaceChildren();legend.replaceChildren();
  bar.classList.remove('peek');legend.classList.remove('peek');
  const limit=parts.length<=5?5:4,collapsed=!openLegends.has(scope);
  for(const [i,g] of parts.entries()){
   const {size,count}=g[scope],percent=stat[metric]?100*g[scope][metric]/stat[metric]:0;
   const share=percent&&percent<.1?'<0.1%':Number(percent.toFixed(1))+'%';
   const text=g.name+' · '+fileCount(count)+' · '+bytes(size)+' · '+share+(metric==='size'?' by size':' by count');
   const segment=document.createElement('button'),label=document.createElement('button');
   for(const b of [segment,label]){
    b.type='button';b.dataset.group=g.name;b.title=text;
    b.setAttribute('aria-label',scopes[scope]+' · '+text);
    b.style.setProperty('--swatch',g.hue);
    b.setAttribute('aria-pressed',String(selected&&filterGroup===g.name));
    b.onpointerenter=()=>highlightGroup(g.name);b.onpointerleave=()=>highlightGroup(null);
    b.onclick=()=>{
     const keyboard=document.activeElement===label;
     highlightGroup(null);selectSource(scope,g.name);
     if(keyboard)[...legend.children].find(el=>el.dataset.group===g.name)?.focus({preventScroll:true});
    };
   }
   segment.tabIndex=-1;segment.style.width=percent+'%';bar.append(segment);
   if(collapsed&&i>=limit&&(!selected||filterGroup!==g.name))continue;
   label.innerHTML='<span class="dot"></span><span>'+esc(g.name)+'</span><span class="num">'+(metric==='size'?bytes(size):fileCount(count))+'</span>';
   legend.append(label);
  }
  if(parts.length>limit){
   const more=document.createElement('button'),n=parts.length-legend.childElementCount;
   more.className='link';more.textContent=collapsed?'+'+n+' more':'Show fewer';
   more.setAttribute('aria-expanded',String(!collapsed));
   more.onclick=()=>{if(collapsed)openLegends.add(scope);else openLegends.delete(scope);mapSizes();legend.lastElementChild.focus({preventScroll:true})};
   legend.append(more);
  }
 }
}
function applyFilters(){
 collapsedMatches.clear();limit=160;
 for(const el of $('space').querySelectorAll('[data-group][aria-pressed]')){
  el.setAttribute('aria-pressed',String(el.closest('[data-source]').dataset.source===source&&el.dataset.group===filterGroup));
 }
 $(stripIds[source]).classList.toggle('filtering',!!filterGroup);
 renderFiles();
 $('results').scrollTop=0;
 $('files').scrollTop=0;
 const top=$('space').getBoundingClientRect().top;
 if(top<document.querySelector('header').getBoundingClientRect().bottom-1)$('space').scrollIntoView({block:'start'});
}
$('groupBy').onchange=()=>{filterGroup='';openLegends.clear();mapSizes();applyFilters()};
metricButtons.forEach(b=>b.onclick=()=>{metric=b.dataset.metric;useActivity=false;mapSizes();renderFiles()});
$('clearGroup').onclick=()=>{filterGroup='';applyFilters()};
$('clearFiles').onclick=()=>{fileScope='';$('pathStatus').value='all';filterGroup='';$('search').value='';applyFilters()};
$('activityWeight').onclick=()=>{useActivity=!useActivity;renderFiles()};
function renderFiles(){
 const p=project(),q=$('search').value.trim().toLowerCase();
 if(!p?.model)return;
 const folders=treeViews.has(filesView),chart=chartViews.has(filesView),active=filesView==='active';
 const filter=onDisk()||inPast()?'all':$('pathStatus').value;
 const work=filter==='overlap'?new Map([...counts()].filter(([,owners])=>owners.length>1)):
  active||filter==='pending'?counts():undefined;
 const extras=!onDisk()&&!work&&!inPast()&&(folders||chart)?[...counts().keys()].filter(path=>!p.model.index.has(path)):[];
 const data=(onDisk()?p.diskModel:p.model).select(q,$('groupBy').value,filterGroup,work,fileScope,extras);
 const diskList=onDisk()&&filesView==='size';
 const list=diskList?data.largest.filter(file=>!file.summary):data.files;
 prepareActivity(data,!!(q||filterGroup||work));drawCrumbs();timeControls();
 viewControls();
 $('fileSort').hidden=!folders;
 if($('fileSort').options)$('fileSort').options[3].hidden=onDisk();
 $('activityWeight').hidden=onDisk()||!chart||filesView==='structure';
 $('activityWeight').setAttribute('aria-pressed',String(useActivity));
 $('fileKey').hidden=onDisk()||!chart&&!folders;
 $('diskNotice').hidden=!onDisk()||!p.diskModel.grouped;
 if(!$('diskNotice').hidden){
  const n=p.diskModel.detailed;
  const note=n?'Scan detail covers the largest '+fileCount(n)+(diskList?'.':' plus groups by extension.'):
   'Saved totals only. Refresh to see individual files.';
  $('diskNotice').innerHTML=note+' '+btn('disk:'+fileScope,'Explore on disk');
 }
 $('pendingKey').hidden=$('overlapKey').hidden=inPast();
 $('timeToggle').hidden=onDisk()||active;
 $('fileTime').hidden=onDisk()||active||$('timeToggle').getAttribute('aria-expanded')!=='true';
 $('match').hidden=!q&&!filterGroup&&!work&&!fileScope;
 $('clearGroup').hidden=!filterGroup;$('clearGroup').textContent=filterGroup+' ×';
 $('clearGroup').setAttribute('aria-label','Remove '+filterGroup+' filter');
 $('clearFiles').hidden=!q&&!filterGroup&&(!filter||filter==='all')&&!fileScope;
 if(!$('match').hidden)$('shown').textContent=fileCount(list.reduce((n,f)=>n+(f.summary?.count??1),0))+' · '+bytes(sumBytes(list));
 $('files').classList.toggle('history',hasHistory());
 $('files').setAttribute('data-view-mode',filesView);
 $('columns').hidden=chart||filesView==='matrix';
 const period=inPast()?'Through '+fileHistory()[step][0]:'Last '+fileHistory().length+' commits';
 $('columns').innerHTML='<span>'+(folders?'Folder or file':'File')+'</span>'+
  (hasHistory()?'<span class="traceheading">'+(filesView==='compact'?'Activity':esc(period)+' →')+'</span>':'')+
  '<span>'+(onDisk()?'Type':active?'Pending in':'Recent commit')+'</span><span>Size</span>';
 let more=false;
 chartGroups=[];
 if(!list.length)$('results').innerHTML=diskList&&data.files.length?'<p>No individual files in this selection.</p>':'<p>No matching files.</p>';
 else if(chart||folders){
  const dir=data.tree.directories.get(fileScope)||data.tree;
  if(chart)$('results').innerHTML=drawChart(dir);
  else{
   const tree=buildTree(dir,!!q);
   $('results').innerHTML=tree.html;
   more=tree.more;
  }
 }else{
  const sorted=active||diskList?list:filesView==='size'?data.largest:
   filePeriod||inPast()?orderRows(list,false,'activity'):data.recent;
  const max=diskList?Math.max(1,sorted[0][1]):data.max;
  $('results').innerHTML=sorted.slice(0,limit).map(file=>fileRow(file,0,max)).join('');
  more=sorted.length>limit;
 }
 if(more)$('results').insertAdjacentHTML('beforeend',btn('more:','Show more','link'));
}
function chooseView(view){
 pauseHistory();
 if(view==='active')step=-1;
 if(!chartViews.has(view)||view==='structure')useActivity=false;
 limit=160;filesView=view;renderFiles();
 $('results').scrollTop=0;
 $('files').scrollTop=0;
}
for(const id of ['search','pathStatus','fileSort']){
 $(id)[id==='search'?'oninput':'onchange']=()=>{
  pauseHistory();collapsedMatches.clear();limit=160;renderFiles();
  $('results').scrollTop=0;
 };
}
function locate(key){
 dismiss();setSource('tracked');resetPathFilters();$('search').value='';expanded.clear();filterGroup='';mapSizes();
 for(let i=0;i<key.length;i++)if(key[i]==='/')expanded.add(key.slice(0,i+1));
 chooseView('tree');
 const findRow=()=>[...$('results').querySelectorAll('button')].find(b=>b.dataset.act==='file:'+key);
 let row=findRow();
 if(!row){
  // A file outside the visible row budget can still be reached directly.
  $('search').value=key;collapsedMatches.clear();renderFiles();
  row=findRow();
 }
 if(row){row.scrollIntoView({block:'center'});row.focus({preventScroll:true})}
}

send('ready');
