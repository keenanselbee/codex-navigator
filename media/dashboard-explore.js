'use strict';

// Extra history and disk detail are panel-local and requested only by the user.
// A request must still belong to the same repository, checkout and HEAD.
let fileScope='',filePeriod,step=-1,playback,requestNumber=0,historyRequest=0,diskRequest=0;
const fileHistory=()=>filePeriod?.history??recentChanges;
const fileHits=()=>filePeriod?.hits??project().model.hits;
const visibleHistory=()=>fileHistory().slice(Math.max(0,step));
const inPast=()=>step>=0;
function positionHits(key){
 const hits=(key.endsWith('/')&&visibleHits?visibleHits:fileHits()).get(key)||[];
 return inPast()?hits.filter(i=>i>=step):hits;
}
function samePending(before,after){
 if(before.size!==after.size)return false;
 for(const [path,owners] of before){
  const next=after.get(path);
  if(!next||next.length!==owners.length||owners.some((f,i)=>f.id!==next[i].id))return false;
 }
 return true;
}
function pauseHistory(){
 if(!playback)return;
 clearInterval(playback);playback=undefined;
 $('playTime').innerHTML=ic('play');
 $('playTime').setAttribute('aria-label',$('playTime').title='Play activity');
}
function resetPathFilters(){
 pauseHistory();step=-1;fileScope='';
 $('pathStatus').value='all';
}
function resetExplorer(fresh){
 pauseHistory();step=-1;historyRequest=diskRequest=0;filePeriod=undefined;
 $('fileRange').value='12';$('filesNotice').hidden=true;
 if(fresh){
  resetPathFilters();
  $('fileSort').value='default';useActivity=false;
  $('fileTime').hidden=true;$('timeToggle').setAttribute('aria-expanded','false');
 }
}
function requestDetails(type,fields){
 const p=project(),request=++requestNumber;
 send(type,{key:p.key,head:p.head,request,...fields});
 return request;
}
function timeControls(){
 const history=fileHistory(),n=history.length,item=history[step];
 const slider=$('fileCursor');
 slider.max=n;slider.value=inPast()?n-1-step:n;
 slider.disabled=!n;
 $('earlier').disabled=step>=n-1;$('playTime').disabled=!n;
 $('later').disabled=$('now').disabled=!inPast();
 const label=item?'Activity through '+item[0]+' / '+dateLabel(item[1])+' / '+item[2]+' (current file tree)':
  'Now / '+n+' commits'+(filePeriod?.limited?' (history limit reached)':'');
 $('timeCaption').textContent=historyRequest?'Loading history...':label;
 $('timeCaption').title=label;
 slider.setAttribute('aria-valuetext',label);
 $('pathStatus').disabled=inPast();
 $('pathStatus').hidden=onDisk()||inPast();
 const all=$('pathStatus').options?.[0];
 if(all)all.textContent=filesView==='active'?'All pending':'All files';
}
function moveCursor(next){
 step=Math.min(fileHistory().length-1,Math.max(-1,next));
 if(!inPast())pauseHistory();
 renderFiles();
}
$('timeToggle').onclick=()=>{
 const toggle=$('fileTime');
 toggle.hidden=!toggle.hidden;
 $('timeToggle').setAttribute('aria-expanded',String(!toggle.hidden));
 if(toggle.hidden){pauseHistory();if(inPast())moveCursor(-1)}
};
$('fileRange').onchange=()=>{
 pauseHistory();step=-1;
 const range=$('fileRange').value;
 historyRequest=0;filePeriod=undefined;$('filesNotice').hidden=true;
 if(range!=='12')historyRequest=requestDetails('history',{range});
 renderFiles();
};
$('fileCursor').oninput=()=>{pauseHistory();moveCursor(fileHistory().length-1-Number($('fileCursor').value))};
$('now').onclick=()=>moveCursor(-1);
$('earlier').onclick=()=>{pauseHistory();moveCursor(step+1)};
$('later').onclick=()=>{pauseHistory();moveCursor(step-1)};
$('playTime').onclick=()=>{
 if(playback){pauseHistory();return}
 if(!fileHistory().length)return;
 if(!inPast())moveCursor(fileHistory().length-1);
 $('playTime').innerHTML=ic('pause');
 $('playTime').setAttribute('aria-label',$('playTime').title='Pause activity');
 playback=setInterval(()=>moveCursor(step-1),900);
};
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)return;
 pauseHistory();
 if(historyRequest){
  historyRequest=0;$('fileRange').value='12';timeControls();
 }
 if(diskRequest){diskRequest=0;if($('diskBrowser'))dismiss()}
});
$('expandFiles').onclick=()=>{
 const full=document.body.classList.toggle('filesFull');
 $('expandFiles').setAttribute('aria-pressed',String(full));
 $('expandFiles').setAttribute('aria-label',$('expandFiles').title=full?'Restore dashboard':'Expand Files');
 $('files').scrollTop=0;
};
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||$('viewGallery').matches(':popover-open')||$('popup').open||event.target.tagName==='INPUT')return;
 if(inPast())moveCursor(-1);
 else if(fileScope)focusDirectory(parentOf(fileScope));
 else if(document.body.classList.contains('filesFull'))$('expandFiles').click();
});
function explorerResult(data){
 const p=project();
 if(!p||p.key!==data.key||p.head!==data.head)return;
 if(data.type==='history'&&data.request===historyRequest&&historyRequest){
  historyRequest=0;pauseHistory();step=-1;
  if(data.history)filePeriod={history:data.history,hits:indexActivity(data.history),limited:data.limited};
  else{
   $('fileRange').value='12';$('filesNotice').hidden=false;
   $('filesNotice').textContent='Could not load that range. Showing the last 12 commits.';
  }
  renderFiles();
 }
 if(data.type==='diskFolder'&&diskRequest&&data.request===diskRequest&&$('popup').open&&$('diskBrowser')){
  diskRequest=0;
  if(!data.entries){$('diskBrowser').textContent='Folder unavailable. Check access or refresh the dashboard.';return}
  const path=data.folder;
  modal(path||'On disk','<div id="diskBrowser">'+
   (path?btn('disk:'+parentOf(path),'Up one folder'):'')+
   '<p class="small dim">'+fileCount(data.count)+' / '+bytes(data.bytes)+
   (data.limited?' / Partial scan':'')+(data.skipped?' / '+data.skipped+' skipped':'')+'</p>'+
   data.entries.map(([key,size,count,dir])=>'<div class="diskRow">'+
    (dir?btn('disk:'+key,ic('folder')+esc(baseName(key)),'filelink'):('<span>'+esc(baseName(key))+'</span>'))+
    '<span class="dim">'+(dir?fileCount(count):'')+'</span><span class="mono">'+bytes(size)+'</span></div>').join('')+
    (data.omitted?'<p>Showing the largest '+data.entries.length+' items. '+data.omitted+' more omitted.</p>':'')+'</div>');
 }
}
function browseDisk(folder){
 modal(folder||'On disk','<p id="diskBrowser">Reading folder...</p>');
 diskRequest=requestDetails('diskFolder',{folder});
}
const baseName=key=>key.replace(/\/$/,'').split('/').pop();
const parentOf=key=>key.slice(0,key.lastIndexOf('/',key.length-2)+1);
function focusDirectory(path){
 if($('popup').open)dismiss();
 pauseHistory();fileScope=path;limit=160;renderFiles();
 $('files').scrollTop=0;$('results').scrollTop=0;
}
function drawCrumbs(){
 $('fileCrumbs').hidden=!fileScope;
 if(!fileScope)return;
 let path='';
 $('fileCrumbs').innerHTML=btn('scope:','Files')+fileScope.split('/').filter(Boolean).map(name=>{
  path+=name+'/';return ic('chev','sm dim')+btn('scope:'+path,esc(name));
 }).join('');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');
 if(!b)return;
 const [op,...parts]=b.dataset.act.split(':'),key=parts.join(':');
 if(op==='disk')browseDisk(key);
 if(op==='scope')focusDirectory(key);
 if(op==='inspect'||op==='diff')requestDetails('inspect',{path:key,diff:op==='diff'});
 if(op==='copyFile')navigator.clipboard.writeText(key).then(()=>b.textContent='Copied',()=>b.textContent='Copy failed');
 if(op==='bucket'){focusDirectory(key);chooseView('tree')}
});
