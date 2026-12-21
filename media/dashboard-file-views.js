'use strict';

const treeViews=new Set(['tree','flow','compact','matrix']);
const chartViews=new Set(['treemap','structure','skyline','sunburst']);
const folderWork=new Map();
let visibleHits;
function prepareActivity(data,filtered){
 if(onDisk())return;
 visibleHits=fileHits();
 // Folder colour and commit counts must describe only matching descendants.
 let paths;
 if(filtered&&(treeViews.has(filesView)||chartViews.has(filesView))){
  paths=new Set(data.files.map(f=>f[0]));
  visibleHits=indexActivity(fileHistory().map(([id,date,title,files])=>[id,date,title,files.filter(p=>paths.has(p))]));
 }

 folderWork.clear();
 if(inPast())return;
 for(const [path,owners] of counts()){
  if(paths&&!paths.has(path))continue;
  for(let i=path.indexOf('/');i>=0;i=path.indexOf('/',i+1)){
   const dir=path.slice(0,i+1);
   let record=folderWork.get(dir);
   if(!record)folderWork.set(dir,record={pending:0,overlap:false});
   record.pending++;
   if(owners.length>1)record.overlap=true;
  }
 }
}
function heat(i){
 if(i<0)return 'var(--muted)';
 const offset=Math.max(0,step),age=(i-offset)/Math.max(1,fileHistory().length-offset-1);
 const pct=Math.round(100*Math.min(1,age<.5?age*2:age*2-1));
 return 'color-mix(in srgb,var(--blue) '+(age<.5?pct:100-pct)+'%,var(--'+(age<.5?'green':'violet')+'))';
}
function activityFor(key){
 if(onDisk()){
  const by=$('groupBy').value,folder=key.endsWith('/'),summary=project().diskModel.index.get(key)?.summary;
  const group=summary?.[by]??category(key,by);
  const ink=folder&&by!=='folder'?undefined:diskColors.get(group);
  return {pending:0,overlap:false,hits:0,last:-1,label:folder?'Folder':summary?.type||typeFor(key)[0],ink:ink||'var(--aqua)'};
 }
 const owners=inPast()?undefined:counts().get(key),dir=folderWork.get(key);
 const pending=dir?.pending??(owners?1:0),overlap=dir?.overlap??(owners?.length>1);
 const hits=positionHits(key),last=hits[0]??-1;
 const label=overlap?'Overlap':dir?pending+' pending':owners?
  (editedPaths.has(key)?'Local edit':'Branch change'):last<0?'Outside range':
  last===Math.max(step,0)?'Latest':fileHistory()[last][1].slice(0,10);
 return {pending,overlap,hits:hits.length,last,label,ink:overlap?'var(--rose)':pending?'var(--amber)':heat(last)};
}
function rankOf(path){
 if(!inPast()){
  const owners=counts().get(path),dir=folderWork.get(path);
  if(owners||dir)return dir?.overlap||owners?.length>1?-3:-2;
 }
 return positionHits(path)[0]??Infinity;
}
function previewFiles(folder){
 const best=[],stack=[folder];
 while(stack.length){
  const dir=stack.pop();
  for(const f of dir.files){
   const rank=rankOf(f[0]);
   if(!Number.isFinite(rank))continue;
   const i=best.findIndex(b=>rank<b.rank);
   if(i>=0||best.length<3)best.splice(i<0?best.length:i,0,{rank,f});
   if(best.length>3)best.pop();
  }
  for(const child of dir.folders)stack.push(child);
 }
 return best.map(b=>b.f);
}
function compactTicks(folder){
 const bins=new Map(),stack=[folder];
 while(stack.length){
  const dir=stack.pop();
  for(const child of dir.folders)stack.push(child);
  for(const f of dir.files){
   const a=activityFor(f[0]);
   bins.set(a.ink,(bins.get(a.ink)||0)+1);
  }
 }
 return '<span class="traces ticks" title="'+fileCount(folder.count)+'">'+[...bins].map(([ink,n])=>
  '<i style="--ink:'+ink+';flex:'+n+'"></i>').join('')+'</span>';
}

function matrixHeading(){
 const history=visibleHistory(),cols=Math.min(12,history.length);
 if(!cols)return '<p class="dim">No commits in this range.</p>';
 const labels=[];
 for(let i=cols-1;i>=0;i--){
  const start=Math.ceil(i*history.length/cols),end=Math.ceil((i+1)*history.length/cols);
  const slice=history.slice(start,end),title=slice.map(([id,,subject])=>id+' '+subject).join(' / ');
  labels.push('<button title="'+esc(title)+'" aria-label="'+esc(title)+'" data-act="column:'+start+','+end+'">'+
   (end>start+1?'<span class="lastBin">'+end+'-</span>'+(start+1):end)+'</button>');
 }
 return '<div class="matrixRow matrixHeading"><span>Folder or file</span><div class="cells">'+labels.join('')+'</div><span>Hits</span></div>';
}
function matrixRow(key,level,dir,open){
 const a=activityFor(key),history=visibleHistory(),cols=Math.min(12,history.length);
 const cells=Array(cols).fill('');
 for(const i of positionHits(key)){
  const slot=Math.floor((i-Math.max(step,0))*cols/history.length);
  if(!cells[slot])cells[slot]=heat(i);
 }
 return '<button class="matrixRow" style="--level:'+level+';--ink:'+a.ink+'" data-act="'+(dir?'dir:':'file:')+esc(key)+'" '+
  (dir?'aria-expanded="'+open+'" ':'')+'title="'+esc(key+' / '+a.label)+'"><span class="matrixName">'+
  (dir?ic(open?'open':'chev')+ic('folder','amber'):fileIcon(key))+esc(baseName(key))+
  (a.pending?' <b>'+(a.overlap?'Overlap':'Pending')+'</b>':'')+'</span><span class="cells">'+
  cells.reverse().map(ink=>'<i'+(ink?' style="background:'+ink+'"':'')+'></i>').join('')+'</span><span>'+a.hits+'</span></button>';
}

function orderRows(items,isDir,order){
 if(!items.length)return items;
 const key=item=>isDir?item.path:item[0];
 if(order==='default')return items;
 if(order==='name')return items.slice().sort((a,b)=>key(a).localeCompare(key(b)));
 if(order==='size')return items.slice().sort((a,b)=>isDir?b.size-a.size:b[1]-a[1]);
 const scores=new Map(items.map(item=>[item,filesView==='matrix'?-positionHits(key(item)).length:rankOf(key(item))]));
 return items.slice().sort((a,b)=>scores.get(a)-scores.get(b));
}

// One budget for the whole tree, including expanded branches and previews.
function buildTree(root,searching){
 const rows=[],matrix=filesView==='matrix',flow=filesView==='flow';
 const order=$('fileSort').value||'default';
 const sort=order==='default'&&(flow||matrix)?'activity':order;
 function visit(dir,level){
  for(const child of orderRows(dir.folders,true,sort)){
   if(rows.length===limit)return true;
   const open=searching?!collapsedMatches.has(child.path):expanded.has(child.path);
   rows.push(matrix?matrixRow(child.path,level,true,open):
    fileRow([child.path,child.size,child.latest,'',child.count,child],level,dir.max,true,open));
   if(open){if(visit(child,level+1))return true}
   else if(flow){
    for(const file of previewFiles(child)){
     if(rows.length===limit)return true;
     rows.push(fileRow(file,level+1,child.max,true));
    }
   }
  }
  if(!dir.sorted){
   dir.files.sort((a,b)=>a[0].localeCompare(b[0]));
   dir.sorted=true;
  }
  for(const file of orderRows(dir.files,false,sort)){
   if(rows.length===limit)return true;
   rows.push(matrix?matrixRow(file[0],level,false,false):fileRow(file,level,dir.max,true));
  }
  return false;
 }
 const more=visit(root,0);
 return {html:(matrix?matrixHeading():'')+rows.join(''),more};
}

document.addEventListener('click',event=>{
 const b=event.target.closest('[data-act^="column:"]');
 if(!b)return;
 const [start,end]=b.dataset.act.slice(7).split(',').map(Number);
 const commits=visibleHistory().slice(start,end);
 const paths=new Set(commits.flatMap(c=>c[3]));
 modal(commits.length===1?commits[0][2]:commits.length+' commits',
  commits.map(([id,date,title])=>'<div>'+btn('commit:'+id,esc(id+' / '+title))+' '+dateLabel(date)+'</div>').join('')+
  '<h3>'+fileCount(paths.size)+'</h3>'+[...paths].slice(0,200).map(key=>'<div>'+btn('gitFile:'+key,esc(key),'filelink')+'</div>').join('')+
  (paths.size>200?'<p>First 200 paths shown.</p>':''));
});

// Bound each chart to legible marks. The remainder is a browsable list,
// never a silent sample. Build only the active chart and its visible levels.
let chartGroups=[];
function chartItems(dir){
 const mode=filesView==='structure'?'count':chartWeight();
 function item(key,size,count,folder){
  const status=activityFor(key);
  return {key,size,count,folder,status,
   value:mode==='hits'?status.hits:mode==='bytes'?(size||0):count};
 }
 const entries=dir.folders.map(f=>item(f.path,f.size,f.count,f));
 for(const file of dir.files)entries.push(item(file[0],file[1],file.summary?.count??1));
 return entries.sort((a,b)=>b.value-a.value||a.key.localeCompare(b.key));
}
function chartLabel(o){
 const quantity=filesView==='structure'?fileCount(o.count):chartWeight()==='hits'?o.value+' touches':chartWeight()==='bytes'?bytes(o.value):fileCount(o.value);
 return o.group!==undefined?o.name+' / '+quantity:o.key+' / '+quantity+' / '+o.status.label;
}
function chartAction(o){
 const action=o.group!==undefined?'group:'+o.group:(o.folder?'scope:':'file:')+o.key;
 return ' data-act="'+esc(action)+'" aria-label="'+esc(chartLabel(o))+'"';
}
function chartButton(o,body,cls,style=''){
 return '<button class="'+cls+'" style="--ink:'+o.status.ink+';'+style+'" title="'+esc(chartLabel(o))+'"'+chartAction(o)+'>'+body+'</button>';
}
function chartName(o){return esc(o.name||baseName(o.key))}
function grouped(items,capacity,minShare=0){
 const total=items.reduce((sum,o)=>sum+o.value,0);
 let take=items.findIndex(o=>o.value<total*minShare);
 if(take<=0)take=items.length;
 if(take===items.length&&take<=capacity)return items;
 take=Math.min(take,capacity-1);
 const rest=items.slice(take),group=chartGroups.push(rest)-1;
 const value=rest.reduce((n,o)=>n+o.value,0);
 const status=rest.find(o=>o.status.overlap)?.status||rest.find(o=>o.status.pending)?.status||
  rest.reduce((best,o)=>o.status.last>=0&&(!best||best.last>o.status.last)?o.status:best,undefined)||{ink:'var(--muted)'};
 return [...items.slice(0,take),{name:rest.length+' more',group,value,count:rest.reduce((n,o)=>n+o.count,0),status}];
}
function groupList(id,start){
 const group=chartGroups[id];
 if(!group)return;
 const page=group.slice(start,start+100);
 modal('More items',page.map(o=>'<div>'+chartButton(o,esc(o.name||o.key),'filelink')+'</div>').join('')+
  (start?btn('group:'+id+':'+(start-100),'Previous'):'')+
  (start+100<group.length?btn('group:'+id+':'+(start+100),'Next'):''));
}
document.addEventListener('click',event=>{
 const arc=event.target.closest('path[data-act^="file:"]');
 if(arc)showFile(arc.dataset.act.slice(5));
 const b=event.target.closest('[data-act^="group:"]');
 if(b){
  const [,id,start]=b.dataset.act.split(':');groupList(+id,Number(start)||0);
 }
});
document.addEventListener('keydown',event=>{
 if((event.key==='Enter'||event.key===' ')&&event.target.matches?.('path[data-act]')){
  event.preventDefault();
  event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
 }
});
function treemap(items){
 const cells=[];
 function pack(nodes,x,y,w,h){
  if(nodes.length>1){
   const sum=nodes.reduce((n,o)=>n+o.value,0);
   let i=1,left=nodes[0].value;
   while(i<nodes.length-1&&Math.abs(sum/2-left-nodes[i].value)<Math.abs(sum/2-left))left+=nodes[i++].value;
   const ratio=left/sum,dx=w*ratio,dy=h*ratio;
   if(w>h*.6){
    pack(nodes.slice(0,i),x,y,dx,h);
    pack(nodes.slice(i),x+dx,y,w-dx,h);
   }else{
    pack(nodes.slice(0,i),x,y,w,dy);
    pack(nodes.slice(i),x,y+dy,w,h-dy);
   }
   return;
  }
  const o=nodes[0],quantity=chartWeight()==='bytes'?bytes(o.value):chartWeight()==='hits'?o.value+' hits':fileCount(o.value);
  const label=quantity+(onDisk()&&o.group===undefined?'':' / '+(o.group!==undefined?'Open list':o.status.label));
  cells.push(chartButton(o,'<strong>'+chartName(o)+'</strong><small>'+esc(label)+'</small>', 'tile',
   'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%'));
 }
 pack(grouped(items,96,.003),0,0,100,100);
 return '<div class="tiles">'+cells.join('')+'</div>';
}
function structure(items){
 const nodes=grouped(items,24);
 const rows=nodes.map(o=>{
  const child=o.folder&&grouped(chartItems(o.folder),3);
  const main=chartButton(o,(o.folder?ic('folder'):ic('file'))+'<span>'+chartName(o)+'</span>','boxNode');
  return '<div class="limb">'+main+'<div class="twigs">'+(child?child.map(c=>chartButton(c,chartName(c),'boxNode')).join(''):'')+'</div></div>';
 });
 return '<div class="structure"><div class="trunk">'+btn('scope:'+parentOf(fileScope),esc(baseName(fileScope)||'Files'),'btn')+'</div><div>'+rows.join('')+'</div></div>';
}
function skyline(items){
 const roots=items.filter(o=>!o.folder);
 if(roots.length>1&&roots.length<items.length){
  const value=roots.reduce((n,o)=>n+o.value,0),count=roots.reduce((n,o)=>n+o.count,0);
  items=items.filter(o=>o.folder);
  items.push({name:fileScope?'Files':'Root files',group:chartGroups.push(roots)-1,roots,count,value,status:{ink:'var(--muted)'}});
 }
 const clusters=grouped(items,18).map(o=>({o,bars:o.folder?grouped(chartItems(o.folder),24):o.roots?grouped(o.roots,24):[o]}));
 const peak=Math.max(1,...clusters.flatMap(({bars})=>bars.map(o=>o.value)));
 return '<div class="skyline">'+clusters.map(({o,bars})=>{
  const barsHtml=bars.map(b=>{
   const ratio=chartWeight()==='bytes'?Math.log1p(b.value)/Math.log1p(peak):b.value/peak;
   return chartButton(b,'','tower','height:'+Math.max(1,100*ratio)+'%');
  }).join('');
  return '<div class="cluster" style="flex:'+Math.max(3,bars.length)+'"><div>'+barsHtml+'</div>'+
   chartButton(o,chartName(o),'clusterName')+'</div>';
 }).join('')+'</div>';
}
function sunburst(items){
 const arcs=[],legend=[],nodes=grouped(items,45,.006);
 function arc(o,a,b,r,R){
  const point=(angle,radius)=>[Math.sin(angle)*radius,-Math.cos(angle)*radius].join(' ');
  const large=b-a>Math.PI?1:0;
  const d='M'+point(a,r)+'L'+point(a,R)+'A'+R+' '+R+' 0 '+large+' 1 '+point(b,R)+
   'L'+point(b,r)+'A'+r+' '+r+' 0 '+large+' 0 '+point(a,r)+'Z';
  arcs.push('<path role="button" tabindex="0"'+chartAction(o)+' style="--ink:'+o.status.ink+'" d="'+d+'"><title>'+esc(chartLabel(o))+'</title></path>');
 }
 function ring(nodes,start,span,inner){
  const sum=nodes.reduce((n,o)=>n+o.value,0);
  for(const o of nodes){
   if(!o.value)continue;
   const length=span*o.value/sum;
   arc(o,start,start+length,inner?74:138,inner?136:188);
   if(inner){
    legend.push(chartButton(o,'<i></i><span>'+chartName(o)+'</span><small>'+(chartWeight()==='bytes'?bytes(o.value):money.format(o.value))+'</small>','arcKey'));
    if(o.folder)ring(grouped(chartItems(o.folder),Math.max(1,Math.floor(length*32))),start,length,false);
   }
   start+=length;
  }
 }
 ring(nodes,0,2*Math.PI-.0001,true);
 return '<div class="radial"><div class="wheel"><svg viewBox="-192 -192 384 384">'+arcs.join('')+'</svg>'+
  btn('scope:'+parentOf(fileScope),esc(baseName(fileScope)||'Files'),'hub')+'</div><div class="keys">'+legend.join('')+'</div></div>';
}
function drawChart(dir){
 const all=chartItems(dir);
 if(filesView==='structure')return structure(all);
 const items=all.filter(o=>o.value>0);
 const omitted=all.length-items.length;
 const chart=items.length?({treemap,skyline,sunburst})[filesView](items):'';
 return chart+(omitted?'<p class="small dim">'+omitted+' items with zero or unknown weight. '+btn('bucket:'+fileScope,'View in Folders')+'</p>':'');
}
