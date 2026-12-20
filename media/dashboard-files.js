'use strict';
const hasHistory=()=>fileHistory().length>0&&filesView!=='active';
const collapsedMatches=new Set();
const viewButtons=Array.from(document.querySelectorAll('[data-view]'));
const viewPicker=$('viewPicker');
for(const button of viewButtons){
 const option=document.createElement('option');
 option.value=button.dataset.view;
 option.textContent=button.textContent;
 viewPicker.append(option);
 button.onclick=()=>pickFileView(button.dataset.view);
}
const moreViews=new Map([['flow','Flow'],['compact','Compact'],['matrix','Matrix'],['treemap','Treemap'],
 ['structure','Structure'],['skyline','Skyline'],['sunburst','Sunburst']]);
for(const [value,label] of moreViews){
 const option=document.createElement('option');option.value=value;option.textContent=label;
 viewPicker.append(option);
}
viewPicker.onchange=()=>pickFileView(viewPicker.value);
function validFileView(view){
 return moreViews.has(view)||viewButtons.some(button=>button.dataset.view===view)?view:'recent';
}
function pickFileView(view){
 if(!project()?.model)return;
 chooseView(validFileView(view));
 send('fileView',{key:project().key,view:filesView});
 if($('filebar').getBoundingClientRect().top<document.querySelector('header').offsetHeight+4)$('files').scrollIntoView({block:'start'});
}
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
function showFile(key){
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
 const info='<span class="date" style="color:'+status.ink+'">'+(related?related.length+' folder'+(related.length===1?'':'s'):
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
 for(const [folder,ext,count,size,special] of p.disk?.groups||[]){
  items.push({folder:folder?folder+'/':'Root files',ext:ext||'No extension',type:special||typeFor('x'+ext)[0],tracked:zero(),disk:{count,size}});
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
 if(filter)$('showTracked').onclick=()=>{dismiss();resetPathFilters();filterGroup=categoryName;$('search').value='';chooseView('recent');applyFilters()};
}
for(const b of document.querySelectorAll('[data-summary]'))b.onclick=()=>comparison(b.dataset.summary);
function highlightGroup(name){
 for(const node of $('distribution').querySelectorAll('[data-group]'))node.classList.toggle('pointed',name!==null&&node.dataset.group===name);
 for(const element of $('distribution').querySelectorAll('.strip,.legend'))element.classList.toggle('peek',name!==null&&Array.from(element.children).some(el=>el.dataset.group===name));
}
function mapSizes(){
 const by=$('groupBy').value,{rows,total}=compareBy(by,inventory());
 metricButtons.forEach(b=>b.setAttribute('aria-pressed',String(metric===b.dataset.metric)));
 for(const scope of summaryScopes){
  const tracked=scope==='tracked',head=$(scopeTotals[scope]),bar=$(stripIds[scope]),legend=$(groupsByScope[scope]);
  const parts=rows.filter(g=>g[scope].count>0).sort((a,b)=>b[scope][metric]-a[scope][metric]||b[scope].size-a[scope].size);
  const stat=total[scope];
  if(!tracked&&!project().disk){
   head.textContent='—';head.title='Calculate on disk';head.setAttribute('aria-label',head.title);
   legend.replaceChildren();bar.replaceChildren();continue;
  }
  head.innerHTML='<span class="units">'+fileCount(stat.count)+'</span><span class="bytesTotal">'+bytes(stat.size)+'</span>';
  head.title=(tracked?project().head:'Working files including ignored files, excluding .git and links')+' · '+money.format(stat.size)+' bytes';
  head.setAttribute('aria-label',scopes[scope]+' · '+fileCount(stat.count)+' · '+bytes(stat.size)+' · Compare');
  bar.setAttribute('aria-label',scopes[scope]+(metric==='size'?' by size':' by count'));
  bar.classList.toggle('filtering',tracked&&!!filterGroup);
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
    if(tracked)b.setAttribute('aria-pressed',String(filterGroup===g.name));
    else b.setAttribute('aria-haspopup','dialog');
    b.onpointerenter=()=>highlightGroup(g.name);b.onpointerleave=()=>highlightGroup(null);
    b.onclick=()=>{
     if(tracked){filterGroup=filterGroup===g.name?'':g.name;applyFilters()}
     else{highlightGroup(null);comparison(scope,g.name)}
    };
   }
   segment.tabIndex=-1;segment.style.width=percent+'%';bar.append(segment);
   if(collapsed&&i>=limit&&(!tracked||filterGroup!==g.name))continue;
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
 for(const el of $('space').querySelectorAll('[data-group][aria-pressed]'))el.setAttribute('aria-pressed',String(el.dataset.group===filterGroup));
 $('strip').classList.toggle('filtering',!!filterGroup);
 renderFiles();
 $('results').scrollTop=0;
 $('files').scrollTop=0;
 const top=$('space').getBoundingClientRect().top;
 if(top<document.querySelector('header').getBoundingClientRect().bottom-1)$('space').scrollIntoView({block:'start'});
}
$('groupBy').onchange=()=>{filterGroup='';openLegends.clear();mapSizes();applyFilters()};
metricButtons.forEach(b=>b.onclick=()=>{metric=b.dataset.metric;mapSizes()});
$('clearGroup').onclick=()=>{filterGroup='';applyFilters()};
$('clearFiles').onclick=()=>{fileScope='';$('pathStatus').value='all';filterGroup='';$('search').value='';applyFilters()};
let userWeight='';
function renderFiles(){
 const p=project(),q=$('search').value.trim().toLowerCase();
 if(!p?.model)return;
 const folders=treeViews.has(filesView),chart=chartViews.has(filesView),active=filesView==='active';
 const filter=inPast()?'all':$('pathStatus').value;
 const work=filter==='overlap'?new Map([...counts()].filter(([,owners])=>owners.length>1)):
  active||filter==='pending'?counts():undefined;
 const extras=!work&&!inPast()&&(folders||chart)?[...counts().keys()].filter(path=>!p.model.index.has(path)):[];
 const data=p.model.select(q,$('groupBy').value,filterGroup,work,fileScope,extras);
 const list=data.files;
 prepareActivity(data,!!(q||filterGroup||work));drawCrumbs();timeControls();
 if(chart)$('weight').value=userWeight||(filesView==='skyline'||filesView==='treemap'?'bytes':'count');
 viewButtons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===filesView));
 viewPicker.value=filesView;
 $('fileSort').hidden=!folders;
 $('weight').hidden=!chart||filesView==='structure';
 $('fileKey').hidden=!chart&&!folders;
 $('pendingKey').hidden=$('overlapKey').hidden=inPast();
 $('timeToggle').hidden=active;
 $('fileTime').hidden=active||$('timeToggle').getAttribute('aria-expanded')!=='true';
 $('match').hidden=!q&&!filterGroup&&!work&&!fileScope;
 $('clearGroup').hidden=!filterGroup;$('clearGroup').textContent=filterGroup+' ×';
 $('clearGroup').setAttribute('aria-label','Remove '+filterGroup+' filter');
 $('clearFiles').hidden=!q&&!filterGroup&&(!filter||filter==='all')&&!fileScope;
 if(!$('match').hidden)$('shown').textContent=fileCount(list.length)+' · '+bytes(sumBytes(list));
 $('files').classList.toggle('history',hasHistory());
 $('files').setAttribute('data-view-mode',filesView);
 $('columns').hidden=chart||filesView==='matrix';
 const period=inPast()?'Through '+fileHistory()[step][0]:'Last '+fileHistory().length+' commits';
 $('columns').innerHTML='<span>'+(folders?'Folder or file':'File')+'</span>'+
  (hasHistory()?'<span class="traceheading">'+(filesView==='compact'?'Activity':esc(period)+' →')+'</span>':'')+
  '<span>'+(active?'Pending in':'Recent commit')+'</span><span>Size</span>';
 let more=false;
 chartGroups=[];
 if(!list.length)$('results').innerHTML='<p>No matching files.</p>';
 else if(chart||folders){
  const dir=data.tree.directories.get(fileScope)||data.tree;
  if(chart)$('results').innerHTML=drawChart(dir);
  else{
   const tree=buildTree(dir,!!q);
   $('results').innerHTML=tree.html;
   more=tree.more;
  }
 }else{
  const sorted=active?list:filesView==='size'?data.largest:
   filePeriod||inPast()?orderRows(list,false,'activity'):data.recent;
  $('results').innerHTML=sorted.slice(0,limit).map(file=>fileRow(file,0,data.max)).join('');
  more=list.length>limit;
 }
 if(more)$('results').insertAdjacentHTML('beforeend',btn('more:','Show more','link'));
}
function chooseView(view){
 pauseHistory();
 if(view==='active')step=-1;
 limit=160;filesView=view;renderFiles();
 $('results').scrollTop=0;
 $('files').scrollTop=0;
}
for(const id of ['search','pathStatus','fileSort','weight']){
 $(id)[id==='search'?'oninput':'onchange']=()=>{
  if(id==='weight')userWeight=$(id).value;
  pauseHistory();collapsedMatches.clear();limit=160;renderFiles();
  $('results').scrollTop=0;
 };
}
function locate(key){
 dismiss();resetPathFilters();$('search').value='';expanded.clear();filterGroup='';mapSizes();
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
