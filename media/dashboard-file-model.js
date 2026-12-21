'use strict';

// One overview per repository and HEAD. Keep the host's [path, bytes, date, hash]
// tuples intact so changing the display order never reorders the source.
function indexActivity(history){
 const hits=new Map();
 // Store commit positions in newest-first order. Count a folder at most once
 // per commit, even when several of its descendants changed together.
 history.forEach((commit,i)=>{
  const mark=path=>{
   const positions=hits.get(path);
   if(!positions)hits.set(path,[i]);
   else if(positions.at(-1)!==i)positions.push(i);
  };
  for(const path of commit[3]){
   mark(path);
   for(let j=path.indexOf('/');j>=0;j=path.indexOf('/',j+1))mark(path.slice(0,j+1));
  }
 });
 return hits;
}

function createFileModel(files,history){
 const index=new Map(),hits=indexActivity(history);
 for(const file of files)index.set(file[0],file);
 const tracked=fileCollection(files);
 let filtered;
 function select(query,by,group,pending,scope='',extras=[]){
  const matches=file=>(!scope||file[0].startsWith(scope))&&(!query||file[0].toLowerCase().includes(query))&&
   (!group||(file.summary?.[by]??category(file[0],by))===group);
  // Work folders can change without a commit. Never cache their paths or
  // fold untracked files into the tracked totals.
  if(pending){
   const rows=Array.from(pending.keys(),path=>index.get(path)||[path,null,'','']).filter(matches);
   rows.sort((a,b)=>pending.get(b[0]).length-pending.get(a[0]).length);
   return fileCollection(rows);
  }
  if(!query&&!group&&!scope&&!extras.length){filtered=undefined;return tracked}
  if(!filtered||filtered.query!==query||filtered.group!==group||filtered.by!==by||filtered.scope!==scope||
    filtered.extras.length!==extras.length||extras.some((p,i)=>p!==filtered.extras[i])){
   const rows=files.filter(matches);
   for(const path of extras)if(matches([path]))rows.push([path,null,'','']);
   filtered={query,by,group,scope,extras,collection:fileCollection(rows)};
  }
  return filtered.collection;
 }
 return {files,index,history,hits,select};
}

// A saved scan has totals only. A live scan adds the largest paths in memory.
// Subtract their contribution before grouping the rest, including zero-byte files.
function diskCategory([folder,ext,count,size,special]){
 return {folder:folder?folder+'/':'Root files',ext:ext||'No extension',
  type:special||typeFor('x'+ext)[0],count,size};
}
function createDiskModel(stats,paths=[]){
 const key=g=>JSON.stringify([g.folder,g.ext,g.type]);
 const groups=new Map(),rows=[],names=new Set();
 for(const tuple of stats.groups){
  const g=diskCategory(tuple);
  groups.set(key(g),g);
 }
 for(const [path,size] of paths){
  const g=groups.get(key({folder:category(path,'folder'),ext:category(path,'ext'),type:category(path,'type')}));
  if(!g?.count||g.size<size)continue;
  g.count--;g.size-=size;
  rows.push([path,size,'','']);names.add(path);
 }
 const detailed=rows.length;
 for(const g of groups.values()){
  if(!g.count)continue;
  const folder=g.folder==='Root files'?'':g.folder;
  const label=g.ext==='No extension'?g.type+' without extension':g.ext;
  let name=folder+'['+label+', '+fileCount(g.count)+']';
  while(names.has(name))name+='+';
  names.add(name);
  const row=[name,g.size,'',''];
  row.summary=g;rows.push(row);
 }
 return {...createFileModel(rows,[]),detailed,grouped:rows.length>detailed};
}

function pendingPaths(states){
 const paths=new Map();
 for(const folder of states){
  for(const path of new Set([...folder.edits,...folder.committed])){
   if(!paths.has(path))paths.set(path,[]);
   paths.get(path).push(folder);
  }
 }
 return paths;
}

function fileCollection(files){
 let tree,recent,largest;
 // Git dates have different UTC offsets. Parse once per distinct date, keeping undated files last.
 const times=new Map([['',-Infinity]]);
 function instant(date){
  if(!times.has(date)){
   const time=Date.parse(date);
   times.set(date,Number.isFinite(time)?time:-Infinity);
  }
  return times.get(date);
 }
 return {
  files,
  max:files.reduce((max,row)=>Math.max(max,row[1]),1),
  get tree(){return tree??=fileHierarchy(files,instant)},
  get recent(){
   return recent??=files.slice().sort((a,b)=>instant(b[2])-instant(a[2])||a[0].localeCompare(b[0]));
  },
  get largest(){return largest??=files.slice().sort((a,b)=>b[1]-a[1])},
 };
}

function fileHierarchy(files,instant){
 const make=path=>({path,size:0,count:0,latest:'',folders:[],files:[],max:1});
 const root=make(''),directories=new Map([['',root]]);
 for(const file of files){
  const [path,size,date]=file;
  let parent=root;
  for(let i=path.indexOf('/');i>=0;i=path.indexOf('/',i+1)){
   const key=path.slice(0,i+1);
   let child=directories.get(key);
   if(!child){
    child=make(key);
    directories.set(key,child);
    parent.folders.push(child);
   }
   parent=child;
  }
  parent.files.push(file);
  parent.size+=size;
  parent.count+=file.summary?.count??1;
  parent.max=Math.max(parent.max,size);
  if(instant(date)>instant(parent.latest))parent.latest=date;
 }
 // Parents are inserted before their children. Sum each subtree once.
 for(const dir of [...directories.values()].reverse()){
  for(const child of dir.folders){
   dir.size+=child.size;
   dir.count+=child.count;
   dir.max=Math.max(dir.max,child.size);
   if(instant(child.latest)>instant(dir.latest))dir.latest=child.latest;
  }
  dir.folders.sort((a,b)=>b.size-a.size);
 }
 directories.delete('');root.directories=directories;
 return root;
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
