import {inheritTextProtection} from './text-protection.js';
import {el,removeDialog} from './dom.js?v=nested-lists-55';
import {sessionTransport} from './session.js';
const cache=new Map(),dimensions=new Map();
export const clampZoom=value=>Number.isFinite(value)?Math.min(8,Math.max(1,value)):1;
export const courseImageAccept='image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg';
export function authorImageFile(options,holder,key='src'){
 if(options.editing&&options.onImageFile)return file=>options.onImageFile(holder,key,file);
}
function imageFileControls(zone,onFile,hasImage){
 const label=hasImage?'Заменить изображение':'Выбрать изображение';
 const input=el('input',{type:'file',accept:courseImageAccept,hidden:''});
 const button=el('button',{type:'button',class:hasImage?'canvas-image-replace':'image-empty canvas-image-choose','aria-label':label,
  onclick:event=>{event.stopPropagation();input.click();}},hasImage?'Заменить':label);
 const status=el('span',{class:'canvas-image-status',role:'status'});
 async function upload(file){
  if(!file||button.disabled)return;
  button.disabled=true;status.textContent='Загружаем изображение…';
  try{await onFile(file);status.textContent='';}
  catch(error){status.textContent=error.message||'Не удалось загрузить изображение';}
  finally{button.disabled=false;}
 }
 input.addEventListener('change',()=>{const file=input.files[0];input.value='';upload(file);});
 for(const name of ['dragenter','dragover'])zone.addEventListener(name,event=>{
  if(!event.dataTransfer?.types.includes('Files'))return;
  event.preventDefault();event.stopPropagation();
  event.dataTransfer.dropEffect=button.disabled?'none':'copy';
  if(!button.disabled)zone.classList.add('is-file-over');
 });
 zone.addEventListener('dragleave',event=>{
  if(!event.relatedTarget||!zone.contains(event.relatedTarget))zone.classList.remove('is-file-over');
 });
 zone.addEventListener('drop',event=>{
  if(!event.dataTransfer?.types.includes('Files'))return;
  event.preventDefault();event.stopPropagation();zone.classList.remove('is-file-over');
  upload(event.dataTransfer.files[0]);
 });
 zone.classList.add('canvas-image-zone');zone.append(input,button,status);
}
export async function resolveMedia(src){
 if(!src.startsWith('asset:'))return {url:src,release(){}};
 return {url:'/api/assets/'+src.slice(6),release(){}};
}
export function courseImage(c,{editing=false,onReady,onFile}={}){
 const figure=el('figure',{}),upload=editing&&onFile;
 if(!c.src){
  if(upload){const zone=el('div',{});imageFileControls(zone,upload,false);figure.append(zone);}
  else figure.append(el('div',{class:'image-empty'},el('span',{},'▧'),el('p',{},'Добавьте изображение')));
  queueMicrotask(()=>onReady?.());return figure;
 }
 const frame=el('div',{class:'image-loader','aria-busy':'true'}),placeholder=el('div',{class:'image-placeholder',role:'status'},el('span',{class:'image-spinner'}),el('span',{},'Загружаем изображение…')),img=el('img',{alt:c.alt,decoding:'async',draggable:'false'});const known=dimensions.get(c.src);if(known){img.width=known.width;img.height=known.height;frame.style.aspectRatio=known.width+'/'+known.height;}frame.append(placeholder,img);
 if(!editing){frame.setAttribute('role','button');frame.tabIndex=0;frame.setAttribute('aria-label','Увеличить изображение'+(c.alt?': '+c.alt:''));const open=()=>{if(frame.classList.contains('is-loaded'))openLightbox(c.src,c.alt,{anchor:frame});};frame.addEventListener('click',open);frame.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});}
 async function load(){
  frame.classList.remove('is-failed','is-loaded');frame.setAttribute('aria-busy','true');placeholder.replaceChildren(el('span',{class:'image-spinner'}),el('span',{},'Загружаем изображение…'));let resolved;
  try{resolved=await resolveMedia(c.src);await new Promise((done,fail)=>{img.onload=done;img.onerror=()=>fail(Error('Не удалось загрузить изображение'));img.src=resolved.url;});if(img.naturalWidth&&img.naturalHeight){dimensions.set(c.src,{width:img.naturalWidth,height:img.naturalHeight});}frame.classList.add('is-loaded');frame.setAttribute('aria-busy','false');onReady?.();}
  catch{frame.classList.add('is-failed');frame.setAttribute('aria-busy','false');placeholder.replaceChildren(el('span',{},'Изображение не загрузилось'),el('button',{type:'button',onclick:e=>{e.stopPropagation();load();}},'Повторить'));}
  finally{resolved?.release();}
 }
 if(upload)imageFileControls(frame,upload,true);
 load();figure.append(frame);if(c.caption)figure.append(el('figcaption',{},c.caption));return figure;
}
export function openLightbox(src,alt='',{anchor}={}){
 const d=el('dialog',{class:'image-lightbox','aria-label':'Просмотр изображения'}),viewport=el('div',{class:'lightbox-viewport'}),img=el('img',{alt,draggable:'false'}),status=el('span',{class:'lightbox-status'},'Загрузка…'),value=el('span',{class:'lightbox-zoom','aria-live':'polite'},'100%');let zoom=1,x=0,y=0,release=()=>{},closed=false,gesture=null;const pointers=new Map();
 function paint(){img.style.transform=`translate(${x}px,${y}px) scale(${zoom})`;value.textContent=Math.round(zoom*100)+'%';viewport.classList.toggle('is-zoomed',zoom>1);}
 function setZoom(next){zoom=clampZoom(next);if(zoom===1){x=0;y=0;}paint();}
 const control=(label,title,action)=>el('button',{type:'button',title,'aria-label':title,onclick:action},label);
 const header=el('div',{class:'lightbox-header'},el('span',{class:'lightbox-caption'},alt||'Изображение'),el('div',{class:'lightbox-controls'},control('−','Уменьшить',()=>setZoom(zoom/1.25)),value,control('+','Увеличить',()=>setZoom(zoom*1.25)),control('↺','Исходный масштаб',()=>setZoom(1)),control('×','Закрыть',()=>d.close())));
 const distance=()=>{const p=[...pointers.values()];return Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y);};
 viewport.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.002));},{passive:false});
 viewport.addEventListener('pointerdown',e=>{if(e.button!==0)return;viewport.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});gesture=pointers.size===2?{distance:distance(),zoom}:{startX:e.clientX,startY:e.clientY,x,y};});
 viewport.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2&&gesture?.distance){setZoom(gesture.zoom*distance()/Math.max(1,gesture.distance));}else if(pointers.size===1&&gesture&&zoom>1){x=gesture.x+e.clientX-gesture.startX;y=gesture.y+e.clientY-gesture.startY;paint();}});
 const end=e=>{pointers.delete(e.pointerId);const p=pointers.values().next().value;gesture=p?{startX:p.x,startY:p.y,x,y}:null;};viewport.addEventListener('pointerup',end);viewport.addEventListener('pointercancel',end);
 viewport.addEventListener('dblclick',()=>setZoom(zoom>1?1:2));d.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(zoom*1.25);}if(e.key==='-'){e.preventDefault();setZoom(zoom/1.25);}});
 viewport.append(status,img);d.append(header,viewport,el('div',{class:'lightbox-help'},'Колесо мыши или +/− — масштаб · Перетаскивание — перемещение · На телефоне — двумя пальцами · Esc — закрыть'));
 const releaseTextProtection=inheritTextProtection(d,anchor);
 d.addEventListener('close',()=>{closed=true;releaseTextProtection();release();removeDialog(d);});document.body.append(d);d.showModal();
 resolveMedia(src).then(r=>{if(closed){r.release();return;}release=r.release;img.onload=()=>status.remove();img.onerror=()=>{status.textContent='Не удалось загрузить изображение';};img.src=r.url;}).catch(()=>status.textContent='Не удалось загрузить изображение');return d;
}
