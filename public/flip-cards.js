import {deleteControl} from './author-controls.js?v=nested-lists-55';
import {el} from './dom.js?v=nested-lists-55';
import {duplicateFlipCard} from './core.js?v=nested-lists-55';
import {bindChapterDrag,reorderChapter} from './editor-ui.js?v=nested-lists-55';
const authorSides=new WeakMap();
export const FLIP_STUDY_DELAY=850;

export function renderFlipCards(content,options,renderParts,textElement){
 const grid=el('div',{class:'flip-cards-grid','data-height-mode':content.heightMode||'fixed',style:{'--flip-columns':Math.min(content.columns,content.cards.length),'--flip-height':content.height+'px'}}),visited=new Set(options.visited||[]),states=[];
 const saved=options.editing?(authorSides.get(content)||new Set()):new Set();
 content.cards.forEach((card,index)=>{
  const root=el('article',{class:'flip-card','data-item-id':card.id,'aria-label':'Карточка '+(index+1)}),inner=el('div',{class:'flip-card-inner'}),seen=el('span',{class:'flip-card-seen','aria-live':'polite'});
  const state={back:options.editing?saved.has(card.id):options.resumeIndex===index*2+1,visible:typeof IntersectionObserver!=='function',timer:null,root,bodies:[],faces:[]};states.push(state);
  function paint(){
   root.classList.toggle('is-flipped',state.back);
   state.faces.forEach((face,n)=>{const active=n===Number(state.back);face.inert=!active;face.setAttribute('aria-hidden',String(!active));});
   const done=visited.has(index*2)&&visited.has(index*2+1);root.classList.toggle('is-studied',done);
   seen.hidden=!options.required;seen.textContent=done?'✓ Изучено':`${Number(visited.has(index*2))+Number(visited.has(index*2+1))} / 2 стороны изучено`;
  }
  function ready(){
   const body=state.bodies[Number(state.back)];
   return body.scrollHeight-body.clientHeight-body.scrollTop<=4&&[...body.querySelectorAll('.image-loader')].every(img=>img.classList.contains('is-loaded'));
  }
  state.arm=()=>{
   clearTimeout(state.timer);const unit=index*2+Number(state.back);
   if(!root.isConnected||!options.required||options.editing||visited.has(unit)||!state.visible||document.visibilityState==='hidden'||!ready())return;
   state.timer=setTimeout(()=>{if(!root.isConnected||!state.visible||document.visibilityState==='hidden'||unit!==index*2+Number(state.back)||!ready())return;visited.add(unit);paint();options.onVisit?.(unit);},FLIP_STUDY_DELAY);
  };
  function flip(focus=false){
   clearTimeout(state.timer);state.back=!state.back;
   if(options.editing){if(state.back)saved.add(card.id);else saved.delete(card.id);authorSides.set(content,saved);}
   paint();state.arm();if(focus)state.faces[Number(state.back)].querySelector('.flip-card-toggle').focus({preventScroll:true});
  }
  for(const [n,key]of ['front','back'].entries()){
   const side=card[key],prefix=`cards.${index}.${key}`,body=el('div',{class:'flip-card-body',tabindex:'0','aria-label':n?'Содержимое обратной стороны':'Содержимое лицевой стороны'});
   const legacyLabel=n?'Обратная сторона':'Лицевая сторона';
   if(side.title&&(side.title!==legacyLabel||side.rich?.title?.length))body.append(textElement('h3',side.title,side.rich?.title,prefix+'.title',options.editing));
   body.append(renderParts(side,index,{...options,partsPath:prefix,onReady:()=>state.arm()}));
   const toggle=el('button',{type:'button',class:'flip-card-toggle','aria-label':n?'Показать лицевую сторону':'Перевернуть карточку',onclick:event=>{event.stopPropagation();flip(true);}},el('span',{'aria-hidden':'true'},'⟳'),el('span',{},n?'нажми, чтобы вернуться':'нажми, чтобы перевернуть'));
   const face=el('div',{class:'flip-card-face flip-card-'+key},body,toggle);state.bodies.push(body);state.faces.push(face);inner.append(face);
   body.addEventListener('scroll',state.arm,{passive:true});
  }
  root.append(inner,seen);
  if(options.editing)root.prepend(el('div',{class:'flip-author-tools'},el('button',{type:'button',class:'accordion-author-button flip-card-drag','aria-label':'Перетащить карточку','aria-pressed':'false'},'⋮⋮'),el('span',{},'Карточка '+(index+1)),el('button',{type:'button',class:'accordion-author-button','aria-label':'Копировать карточку с обеими сторонами',onclick:()=>{if(duplicateFlipCard(content,index))options.onAccordionEdit?.();}},'⧉'),deleteControl('Удалить флип-карту',()=>options.onRemoveUnit?.('cards',index))));
  else{
   let pointer=null,moved=false;
   root.addEventListener('pointerdown',event=>{pointer={x:event.clientX,y:event.clientY};moved=false;});
   root.addEventListener('pointermove',event=>{if(pointer&&Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>8)moved=true;});
   root.addEventListener('pointercancel',()=>{pointer=null;moved=true;});
   root.addEventListener('click',event=>{pointer=null;if(moved||event.defaultPrevented||event.target?.closest?.('button,a,[role="button"],[data-rich-note],[data-rich-spoiler]')||globalThis.getSelection?.()?.isCollapsed===false)return;flip();});
  }
  paint();grid.append(root);
 });
 if(options.editing)bindChapterDrag(grid,(source,target,placement)=>{if(reorderChapter(content.cards,source,target,placement))options.onAccordionEdit?.();},{rowSelector:'.flip-card',handleSelector:'.flip-card-drag',idKey:'itemId',directChildren:true,grid:true,scrollElement:options.scrollElement});
 let visibilityObserver,cleanup;
 const visibilityChanged=()=>states.forEach(s=>s.arm());
 queueMicrotask(()=>{
  if(!grid.isConnected||!options.required||options.editing)return;
  if(typeof IntersectionObserver==='function'){
   visibilityObserver=new IntersectionObserver(entries=>{for(const entry of entries){const state=states.find(s=>s.root===entry.target);if(state){state.visible=entry.isIntersecting&&entry.intersectionRatio>=.3;state.arm();}}},{threshold:.3});
   states.forEach(s=>visibilityObserver.observe(s.root));
  }
  states.forEach(s=>s.arm());document.addEventListener?.('visibilitychange',visibilityChanged);
  if(typeof MutationObserver==='function'){
   cleanup=new MutationObserver(()=>{if(!grid.isConnected){states.forEach(s=>clearTimeout(s.timer));visibilityObserver?.disconnect();document.removeEventListener?.('visibilitychange',visibilityChanged);cleanup.disconnect();}});
   cleanup.observe(document.body,{childList:true,subtree:true});
  }
 });
 return grid;
}
