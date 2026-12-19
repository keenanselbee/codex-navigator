'use strict';

// Only the note references travel with edits. Fetch saved pixels on opening a
// repository, and release the previews when the notes change or the tab switches.
function releaseImages(groups){
 for(const image of groups?.flat()||[])if(image.url)URL.revokeObjectURL(image.url);
}
function loadImages(p,groups){
 releaseImages(p.images);
 p.images=p.prompts.map((_,i)=>(groups?.[i]||[]).map(id=>({id})));
 for(const image of p.images.flat())send('noteImage',{key:p.key,imageId:image.id});
}
function receiveImage(data){
 const p=project();
 if(!p||data.key!==p.key)return;
 const image=p.images.flat().find(item=>item.id===data.imageId);
 if(!image||image.url)return;
 if(data.bytes?.length){
  image.blob=new Blob([data.bytes],{type:'image/png'});
  image.url=URL.createObjectURL(image.blob);
 }else image.missing=true;
 renderImages(p,p.images.find(group=>group.includes(image)));
}
function imageDraft(p){
 const uploads=[];
 const images=p.images.map(group=>group.map(image=>{
  if(image.bytes&&!image.sent){
   uploads.push({id:image.id,bytes:image.bytes});
   image.sent=p.saving;
  }
  return image.id;
 }));
 return {images,uploads};
}

async function pasteImages(event,p,group){
 const files=Array.from(event.clipboardData?.files||[]).filter(file=>file.type.startsWith('image/'));
 if(!files.length)return; // Leave text paste and its undo history to the textarea.
 event.preventDefault();
 if(p.pasting){flash('Finishing the previous paste','problem');return}
 const existing=p.images.flat();
 if(existing.length+files.length>32){flash('32 images per repo maximum','problem');return}
 if(existing.some(item=>!item.blob&&!item.missing)){flash('Images still loading. Paste again.','problem');return}
 let size=existing.reduce((sum,item)=>sum+(item.blob?.size||0),0);
 const added=[];
 p.pasting=true;
 try{
  for(const file of files){
   if(!/^image\/(png|jpeg|webp|bmp|gif)$/.test(file.type)){flash('Paste a screenshot or raster image','problem');return}
   if(file.size>8*1024*1024){flash('Image exceeds 8 MiB','problem');return}
   const bitmap=await createImageBitmap(file);
   const canvas=document.createElement('canvas');
   try{
    const {width,height}=bitmap;
    if(width>8192||height>8192||width*height>16777216){flash('Image too large. Try a crop.','problem');return}
    canvas.width=width;canvas.height=height;
    canvas.getContext('2d').drawImage(bitmap,0,0);
   }finally{bitmap.close()}
   // Re-encode as a static PNG so previews and clipboard writes use the same pixels.
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   canvas.width=canvas.height=0;
   if(!blob)throw Error('Failed to encode PNG');
   size+=blob.size;
   if(blob.size>8*1024*1024||size>32*1024*1024){flash('8 MiB per image, 32 MiB per repo','problem');return}
   added.push({id:crypto.randomUUID().replaceAll('-',''),blob,bytes:new Uint8Array(await blob.arrayBuffer())});
  }
 }catch{flash('Could not paste image','problem');return}
 finally{p.pasting=false}
 if(p!==project()||!p.images.includes(group))return;
 for(const image of added)image.url=URL.createObjectURL(image.blob);
 group.push(...added);
 renderImages(p,group);persist();
}

async function copyImage(image,button){
 try{
  await navigator.clipboard.write([new ClipboardItem({'image/png':image.blob})]);
 }catch{flash('Image copy failed. Try again.','problem');return}
 copiedFeedback(button);
}
function renderImages(p,group){
 const i=p.images.indexOf(group),entry=$('todos').children[i];
 if(!entry)return;
 entry.querySelector('.tools button:last-child').hidden=p.prompts.length===1&&!p.prompts[i]&&!group.length;
 entry.querySelector('.attachments').replaceChildren(...group.map((image,index)=>{
  const item=document.createElement('div'),label='image '+(index+1)+' in note '+(i+1);
  item.className='attachment';
  item.innerHTML='<button class="preview" title="Preview image" aria-label="Preview '+label+'"></button>'+
   '<button title="Copy image" aria-label="Copy '+label+'">'+ic('copy')+'</button>'+
   '<button title="Remove image" aria-label="Remove '+label+'">'+ic('close')+'</button>';
  const [preview,copy,remove]=item.children;
  preview.disabled=copy.disabled=!image.url;
  if(image.url){
   const thumb=document.createElement('img');
   thumb.alt='';thumb.loading='lazy';thumb.src=image.url;preview.append(thumb);
  }else preview.textContent=image.missing?'Unavailable':'Loading...';
  preview.onclick=()=>{
   modal('Note '+(i+1)+' / Image '+(index+1),'<img class="fullImage" alt="Pasted image">');
   $('dcontent').firstChild.src=image.url;
  };
  copy.onclick=()=>copyImage(image,copy);
  remove.onclick=()=>{
   modal('Remove image?', '<div class="row"><button class="btn" id="cancel">Cancel</button><button class="btn last" id="deleteImage">Remove</button></div>');
   $('cancel').onclick=dismiss;$('cancel').focus();
   $('deleteImage').onclick=()=>{
    dismiss();
    if(p!==project()||p.images[i]!==group||group[index]!==image)return;
    releaseImages([group.splice(index,1)]);renderImages(p,group);persist();focusPrompt(i);
   };
  };
  return item;
 }));
}
