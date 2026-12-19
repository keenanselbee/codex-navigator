'use strict';

// Size the controlled pane as a fraction of its parent. CSS clamps it while
// the editor is small without overwriting the user's preferred proportions.
(()=>{
 const sizes=JSON.parse(document.querySelector('main').dataset.layout);
 function split(name,min,other,reverse=false){
  const bar=$(name+'Split'),parent=bar.parentElement,pane=$(bar.getAttribute('aria-controls'));
  const vertical=bar.getAttribute('aria-orientation')==='vertical';
  const length=vertical?'clientWidth':'clientHeight',axis=vertical?'clientX':'clientY';
  const arrows=vertical?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];
  const sign=reverse?-1:1;
  const max=()=>parent[length]-other-1;
  // Measure to the divider so margins and scrollbars never shift the drag origin.
  function size(){
   const bounds=parent.getBoundingClientRect(),edge=bar.getBoundingClientRect();
   if(!vertical)return edge.top-bounds.top;
   return reverse?bounds.right-edge.right:edge.left-bounds.left;
  }
  const apply=value=>{
   if(value===undefined)parent.style.removeProperty('--'+name);
   else parent.style.setProperty('--'+name,'clamp('+min+'px,'+(100*value)+'%,100% - '+(other+1)+'px)');
  };
  function save(value){
   apply(value);
   if(value===sizes[name])return;
   if(value===undefined)delete sizes[name];else sizes[name]=value;
   send('layout',{sizes});
  }
  const fraction=px=>Math.max(min,Math.min(max(),px))/parent[length];
  const observer=new ResizeObserver(()=>{
   if(!bar.getClientRects().length)return;
   bar.setAttribute('aria-valuemin',min);
   bar.setAttribute('aria-valuemax',max());
   const current=Math.round(size());
   bar.setAttribute('aria-valuenow',current);
   bar.setAttribute('aria-valuetext',current+' pixels');
  });
  observer.observe(parent);
  observer.observe(pane);
  observer.observe(bar);
  bar.title='Drag or use the arrow keys to resize. Double-click or press Enter to reset.';
  let drag;
  bar.onpointerdown=e=>{
   if(drag||!e.isPrimary||e.button!==0)return;
   bar.setPointerCapture(e.pointerId);
   bar.focus({preventScroll:true});
   drag={id:e.pointerId,start:e[axis],size:size()};
   bar.classList.add('dragging');
  };
  bar.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   if(!bar.getClientRects().length){finish(false);return}
   const delta=sign*(e[axis]-drag.start);
   drag.value=delta?fraction(drag.size+delta):undefined;
   apply(drag.value??sizes[name]);
  };
  function finish(commit){
   const {id,value}=drag;
   drag=undefined;
   bar.classList.remove('dragging');
   if(bar.hasPointerCapture(id))bar.releasePointerCapture(id);
   if(commit&&value!==undefined)save(value);else apply(sizes[name]);
  }
  bar.onpointerup=e=>{if(drag?.id===e.pointerId)finish(true)};
  bar.onlostpointercapture=bar.onpointercancel=e=>{if(drag?.id===e.pointerId)finish(false)};
  bar.ondblclick=()=>save(undefined);
  bar.onkeydown=e=>{
   if(drag){if(e.key==='Escape')finish(false);return}
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   const i=arrows.indexOf(e.key);
   if(i!==-1)save(fraction(size()+sign*(i===0?-10:10)));
   else if(e.key==='Home')save(fraction(min));
   else if(e.key==='End')save(fraction(max()));
   else if(e.key==='Enter')save(undefined);
   else return;
   e.preventDefault();
  };
  apply(sizes[name]);
 }
 split('todo',240,430,true);
 split('history',260,260);
 split('activity',112,180);
})();
