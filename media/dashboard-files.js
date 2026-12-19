'use strict';
function folders(list,root=''){
 const map=new Map();
 for(const file of list){
  const tail=file[0].slice(root.length);
  if(!tail.includes('/'))continue;
  const name=root+tail.split('/')[0]+'/';
  if(!map.has(name))map.set(name,[]);
  map.get(name).push(file);
 }
 return [...map].map(([path,group])=>[path,group.reduce((a,x)=>a+x[1],0),group.reduce((a,x)=>a>x[2]?a:x[2],''),'',group.length,group]).sort((a,b)=>b[1]-a[1]);
}
const hasHistory=()=>recentChanges.length>0&&filesView!=='active';
function historyIndex(commits){
 const index=new Map();
 commits.forEach((commit,i)=>{
  const mark=key=>index.set(key,(index.get(key)||0)|(1<<i));
  for(const path of commit[3]){
   mark(path);
   for(let j=path.indexOf('/');j>=0;j=path.indexOf('/',j+1))mark(path.slice(0,j+1));
  }
 });
 return index;
}
function trace(path){
 if(!hasHistory())return '';
 const hits=project().historyIndex.get(path)||0;
 const matched=recentChanges.map((_,i)=>!!(hits&(1<<i)));
 const n=matched.filter(Boolean).length;
 const label=n+' of the last 12 commits, latest on the right';
 return '<span class="traces" aria-label="'+label+'" title="'+label+'">'+matched.reverse().map(hit=>'<i class="'+(hit?'hit':'')+'"></i>').join('')+'</span>';
}
function changeList(key){

 const hits=project().historyIndex.get(key)||0;
 const history=recentChanges.filter((_,i)=>hits&(1<<i));
 if(!history.length)return '';
 return '<h3>In the last 12 commits</h3><ul class="recents">'+history.map(([id,date,subject])=>'<li><time>'+dateLabel(date)+'</time><span>'+esc(subject)+'</span></li>').join('')+'</ul>';
}
function showFile(key){
 const item=project().files.find(row=>row[0]===key),owners=counts().get(key)||[];
 const details=owners.map(f=>'<div class="block"><strong>'+esc(f.branch||'Detached HEAD')+'</strong><p class="mono">'+esc(f.root)+'</p><p>'+(f.edits.includes(key)?'Local change':'Committed on this branch')+'</p></div>').join('');
 modal(key,(item?'<p>'+bytes(item[1])+' tracked</p>':'')+
  (owners.length>1?'<p class="amber">Same path in separate folders. Check the changes before integrating.</p>':'')+
  details+changeList(key)+'<div class="row">'+(item?btn('locate:'+key,'Show in folders','btn'):'')+btn('todo:'+key,'Add to TODO','btn')+'</div>');
}
function fileIcon(name){
 const [type,color]=typeFor(name);
 return ic(type==='Images'?'image':type==='Code'?'code':'file',color);
}
function fileRow(f,level,max,tree=false){
 const [path,n,d,hash,count,children]=f;
 const open=expanded.has(path),name=path.replace(/\/$/,'').split('/').pop(),parent=path.includes('/')?path.slice(0,path.lastIndexOf('/')):'';
 const contents=children?ic(open?'open':'chev','sm dim')+ic('folder','amber')+`<span class="dir">${esc(name)}</span><span class="tiny dim">${count}</span>`:fileIcon(name)+`<span class="filepath"><span class="filename">${esc(name)}</span>${!tree&&parent?`<span class="tiny dim">${esc(parent)}/</span>`:''}</span>`;
 const related=filesView==='active'?counts().get(path):null;
 const info=related?'<span class="date '+(related.length>1?'amber':'blue')+'" style="color:var(--'+(related.length>1?'amber':'blue')+')">'+related.length+' folder'+(related.length===1?'':'s')+'</span>':'<span class="date">'+dateLabel(d)+(hash?'<span class="mono brief">'+esc(hash)+'</span>':'')+'</span>';
 const bar=100*Math.log2(1+n/1024)/Math.log2(1+max/1024);
 return `<button class="file" style="--level:${level}" data-act="${children?'dir':'file'}:${esc(path)}" ${children?'aria-expanded="'+open+'"':''}><span class="path">${contents}</span>${trace(path)}${info}
 <span class="bytes"><span class="sizebar"><b style="width:${bar}%"></b></span>${(n===null?'—':bytes(n))}</span></button>`;
}
function buildTree(list,base='',level=0){
 const roots=folders(list,base),leaf=list.filter(f=>!f[0].slice(base.length).includes('/')).sort((a,b)=>a[0].localeCompare(b[0]));
 const items=roots.concat(leaf),max=items.reduce((n,f)=>Math.max(n,f[1]),1);
 return items.slice(0,limit).map(f=>fileRow(f,level,max,true)+(f[5]&&expanded.has(f[0])?buildTree(f[5],f[0],level+1):'')).join('');
}
const types=[
 ['Code','blue',/\.(?:[cm]?[jt]sx?|css|scss|html?|py|ps1|sh|cmd|bat|java|go|rs|c|cpp|h|cs)$/i],
 ['Images','violet',/\.(?:png|gif|jpe?g|svg|webp|pdn|ico|avif|bmp)$/i],
 ['Docs','aqua',/(?:\.(?:md|mdx|txt|rst|pdf|docx?)|(?:^|\/)(?:license|notice|readme))$/i],
 ['Config','amber',/\.(?:jsonc?|ya?ml|xml|toml|code-workspace|ini|gitignore|vscodeignore|editorconfig|gitattributes)$/i],
 ['Audio','green',/\.(?:wav|mp3|flac|opus|ogg|m4a)$/i],
 ['Video','amber',/\.(?:mp4|mov|webm|mkv)$/i],
 ['Cache','peach',/\.(?:cache|tsbuildinfo)$/i],
 ['Data','rose',/\.(?:jsonl|sqlite|sqlite-wal|sqlite-shm|db|vscdb|dat|sql)$/i],
 ['Logs','lime',/\.log$/i],
 ['Backups','periwinkle',/\.(?:old|backup)$/i],
 ['Packages','blue',/\.(?:zip|tar|gz|tgz|vsix|asar)$/i],
 ['Build output','green',/\.(?:map|exe|node|dll|pdb|wasm)$/i],
 ['Other','muted',/.*/]
];
const typeFor=path=>types.find(([,color,match])=>match.test(path));
function category(path,by){
 if(by==='folder')return path.includes('/')?path.split('/')[0]+'/':'Root files';
 if(by==='ext'){
  const name=path.split('/').pop(),dot=name.lastIndexOf('.');
  return dot<=0?'No extension':name.slice(dot).toLowerCase();
 }
 return typeFor(path)[0];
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
 const p=project(),items=p.files.map(([name,size])=>({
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
 modal(categoryName||'Repository files','<div class="compareStats"><div class="statLine head"><span>'+summaryName[nested]+'</span><span>Tracked</span><span>On disk</span></div>'+line({...total,name:'Total'})+rows.map(line).join('')+'<p>'+text+'</p>'+filter+'</div>');
 if(filter)$('showTracked').onclick=()=>{dismiss();filterGroup=categoryName;$('search').value='';chooseView('recent');applyFilters()};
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
$('clearFiles').onclick=()=>{filterGroup='';$('search').value='';applyFilters()};
function renderFiles(){
 const p=project(),q=$('search').value.trim().toLowerCase();
 const active=counts();
 const source=filesView==='active'?[...active.keys()].map(name=>p.index.get(name)||[name,null,'','']):p.files;
 const list=source.filter(x=>(filesView!=='active'||active.has(x[0]))&&(!filterGroup||category(x[0],$('groupBy').value)===filterGroup)&&x[0].toLowerCase().includes(q));
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===filesView));
 $('match').hidden=!q&&!filterGroup;
 $('clearGroup').hidden=!filterGroup;$('clearGroup').textContent=filterGroup+' ×';
 $('clearGroup').setAttribute('aria-label','Remove '+filterGroup+' filter');
 $('clearFiles').hidden=!q;
 $('shown').textContent=fileCount(list.length)+' · '+bytes(sumBytes(list));
 $('files').classList.toggle('history',hasHistory());
 $('columns').innerHTML='<span>'+(filesView==='tree'?'Folder or file':'File')+'</span>'+(hasHistory()?'<span class="traceheading">Last 12 commits →</span>':'')+'<span>'+(filesView==='active'?'Pending in':'Recent commit')+'</span><span>Size</span>';
 const desc=filesView==='active'?((a,b)=>active.get(b[0]).length-active.get(a[0]).length):filesView==='size'?((a,b)=>b[1]-a[1]):((a,b)=>b[2].localeCompare(a[2])||a[0].localeCompare(b[0]));
 const max=list.reduce((n,f)=>Math.max(n,f[1]),1);
 if(q&&filesView==='tree')for(const f of list.slice(0,limit))for(let j=0;j<f[0].length;j++)if(f[0][j]==='/')expanded.add(f[0].slice(0,j+1));
 $('results').innerHTML=list.length?(filesView==='tree'?buildTree(list):list.sort(desc).slice(0,limit).map(x=>fileRow(x,0,max)).join('')):'<p>No matching files.</p>';
 if(list.length>limit)$('results').insertAdjacentHTML('beforeend',btn('more:','Show more','link'));
}
function chooseView(view){
 limit=160;filesView=view;renderFiles();
 $('results').scrollTop=0;
 $('files').scrollTop=0;
}
document.querySelectorAll('[data-view]').forEach(btn=>btn.onclick=()=>{chooseView(btn.dataset.view);if($('filebar').getBoundingClientRect().top<document.querySelector('header').offsetHeight+4)$('files').scrollIntoView({block:'start'})});
$('search').oninput=renderFiles;
function locate(key){
 dismiss();$('search').value='';expanded=new Set();filterGroup='';mapSizes();
 for(let i=0;i<key.length;i++)if(key[i]==='/')expanded.add(key.slice(0,i+1));
 chooseView('tree');
 const row=[...$('results').querySelectorAll('button')].find(b=>b.dataset.act==='file:'+key);
 if(row){row.scrollIntoView({block:'center'});row.focus({preventScroll:true})}
}

send('ready');
