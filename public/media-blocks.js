import {deleteControl} from './author-controls.js?v=nested-lists-55';
import {el} from './dom.js?v=nested-lists-55';
import {authorImageFile,courseImage} from './media-viewer.js?v=nested-lists-55';
import {photoShares,newPhoto} from './core.js?v=nested-lists-55';
import {STUDY_OPEN_DELAY} from './study.js?v=nested-lists-55';
export function photoFigure(item,index,options,textElement,onReady){
 const figure=courseImage({...item,caption:''},{...options,onReady,onFile:authorImageFile(options,item)});
 if(item.caption||options.editing)figure.append(textElement('figcaption',item.caption,item.rich?.caption,`items.${index}.caption`,options.editing));
 return figure;
}
export function renderPhotos(content,options,textElement){
 const shares=photoShares(content.items),grid=el('div',{class:'photo-grid',style:{gridTemplateColumns:content.items.map(i=>`minmax(0,${i.weight}fr)`).join(' ')}});
 content.items.forEach((item,i)=>{const figure=photoFigure(item,i,options,textElement),copy=item.body||options.editing?textElement('div',item.body||'',item.rich?.body,`items.${i}.body`,options.editing):null;
 const cell=el('div',{class:'photo-cell','data-item-id':item.id,'data-text-position':item.textPosition||'below'},...(item.textPosition==='above'?[copy,figure]:[figure,copy]));if(copy){copy.classList.add('photo-body');if(options.editing){copy.setAttribute('aria-label','Текст изображения '+(i+1));copy.setAttribute('data-placeholder','Добавьте текст изображения');}}if(options.editing)cell.prepend(el('div',{class:'unit-author-tools'},el('span',{},Math.round(shares[i])+'% ширины'),deleteControl('Удалить изображение из ряда',()=>options.onRemoveUnit?.('items',i))));grid.append(cell);});return grid;
}
const authorSlides=new WeakMap();
export function appendCarouselSlide(content){
 if(content.items.length>=100)return null;
 const item=newPhoto();content.items.push(item);authorSlides.set(content,content.items.length-1);return item;
}
export function renderCarousel(content,options,textElement){
 const count=content.items.length,root=el('div',{class:'image-carousel',role:'region','aria-roledescription':'карусель','aria-label':'Карусель изображений'}),viewport=el('div',{class:'carousel-viewport'}),track=el('div',{class:'carousel-track'}),counter=el('span',{class:'carousel-counter','aria-live':'polite'}),seen=el('span',{class:'carousel-seen'}),visited=new Set(options.visited||[]),loaded=new Set();
 let current=options.editing?Math.min(authorSlides.get(content)||0,count-1):0,position=count>1?current+1:0,busy=false,visitTimer=null,transitionTimer=null,pointer=null,suppressUntil=0,observer=null,visibilityObserver=null,visible=typeof IntersectionObserver!=='function';
 const slide=(item,index,clone=false)=>{
  const node=el('div',{class:'carousel-slide',role:'group','aria-roledescription':'слайд','aria-label':`${index+1} из ${count}`,...(clone?{'aria-hidden':'true',inert:''}:{'data-slide-index':index})},photoFigure(item,index,clone?{...options,editing:false}:options,textElement,clone?undefined:()=>{loaded.add(index);if(index===current)armVisit();}));return node;
 };
 if(count>1)track.append(slide(content.items[count-1],count-1,true));
 content.items.forEach((item,i)=>track.append(slide(item,i)));
 if(count>1)track.append(slide(content.items[0],0,true));
 function paint(){
  track.style.transform=`translateX(${-position*100}%)`;counter.textContent=`${current+1} / ${count}`;
  seen.textContent=options.required?(visited.has(current)?'✓ Просмотрено':'Посмотрите изображение') : '';
  for(const node of track.children){if(node.hasAttribute('data-slide-index')){const active=Number(node.getAttribute('data-slide-index'))===current;node.inert=!active;node.setAttribute('aria-hidden',String(!active));}}
 }
 function armVisit(){
  clearTimeout(visitTimer);if(!options.required||options.editing||busy||!visible||document.visibilityState==='hidden'||!loaded.has(current)||visited.has(current))return;
  const index=current;visitTimer=setTimeout(()=>{if(!root.isConnected||current!==index||busy||!visible||document.visibilityState==='hidden')return;visited.add(index);paint();options.onVisit?.(index);},STUDY_OPEN_DELAY);
 }
 function finish(){
  if(!busy)return;clearTimeout(transitionTimer);busy=false;
  if(position===0||position===count+1){position=current+1;track.style.transition='none';paint();void track.offsetWidth;track.style.transition='';}
  armVisit();
 }
 function move(delta){
  if(busy||count<2)return;clearTimeout(visitTimer);busy=true;current=(current+delta+count)%count;if(options.editing)authorSlides.set(content,current);position+=delta;paint();transitionTimer=setTimeout(finish,420);
 }
 track.addEventListener('transitionend',event=>{if(event.target===track)finish();});
 const previous=el('button',{type:'button',class:'carousel-arrow','aria-label':'Предыдущее изображение',...(count<2?{disabled:''}:{}),onclick:()=>move(-1)},'←'),next=el('button',{type:'button',class:'carousel-arrow','aria-label':'Следующее изображение',...(count<2?{disabled:''}:{}),onclick:()=>move(1)},'→');
 const add=options.editing&&options.onAccordionEdit?el('button',{class:'button carousel-add-slide',type:'button',
  ...(count>=100?{disabled:'',title:'Максимум 100 слайдов'}:{}),onclick:()=>{
   if(!appendCarouselSlide(content))return;
   const block=root.closest('[data-block-id]');
   const id=block?.dataset.blockId;
   options.onAccordionEdit();
   if(id)document.querySelector('[data-block-id="'+id+'"] .carousel-add-slide:not(:disabled)')?.focus({preventScroll:true});
  }},'Добавить слайд'):null;
 viewport.append(track);root.append(viewport,el('div',{class:'carousel-controls'},previous,counter,next,add,options.editing?deleteControl('Удалить текущий слайд',()=>options.onRemoveUnit?.('items',current)):null),seen);
 if(count>1&&!options.editing)root.append(el('p',{class:'carousel-help'},'Листайте стрелками или свайпом. Нажмите на изображение, чтобы увеличить.'));
 root.addEventListener('keydown',event=>{if(event.target.closest?.('[contenteditable="true"]'))return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();move(event.key==='ArrowRight'?1:-1);}});
 viewport.addEventListener('pointerdown',event=>{if(event.isPrimary===false||event.button!==0||event.target.closest?.('[contenteditable="true"]'))return;pointer={id:event.pointerId,x:event.clientX,y:event.clientY};});
 viewport.addEventListener('pointerup',event=>{
  if(!pointer||pointer.id!==event.pointerId)return;const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;pointer=null;
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){suppressUntil=Date.now()+500;move(dx<0?1:-1);}
 });
 viewport.addEventListener('pointercancel',()=>pointer=null);
 viewport.addEventListener('click',event=>{if(Date.now()<suppressUntil){event.preventDefault();event.stopPropagation();}},true);
 paint();
 const visibilityChanged=()=>{if(document.visibilityState==='hidden')clearTimeout(visitTimer);else armVisit();};
 queueMicrotask(()=>{
  if(!root.isConnected)return;
  if(options.required&&!options.editing&&typeof IntersectionObserver==='function'){visibilityObserver=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);if(visible)armVisit();else clearTimeout(visitTimer);},{threshold:.4});visibilityObserver.observe(viewport);}
  document.addEventListener?.('visibilitychange',visibilityChanged);
  if(typeof MutationObserver==='function'){observer=new MutationObserver(()=>{if(!root.isConnected){clearTimeout(visitTimer);clearTimeout(transitionTimer);visibilityObserver?.disconnect();document.removeEventListener?.('visibilitychange',visibilityChanged);observer.disconnect();}});observer.observe(document.body,{childList:true,subtree:true});}
 });
 return root;
}
