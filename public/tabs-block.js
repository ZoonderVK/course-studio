import {deleteControl} from './author-controls.js?v=nested-lists-55';
import {el} from './dom.js?v=nested-lists-55';
import {duplicateAccordionItem} from './core.js?v=nested-lists-55';
import {STUDY_OPEN_DELAY} from './study.js?v=nested-lists-55';
const authorSelections=new WeakMap();
export function renderTabs(content,options,renderParts,textElement){
 const count=content.items.length,saved=options.editing?(options.authorItemId||authorSelections.get(content)):null;
 const mediaQuery=globalThis.matchMedia?.('(max-width:600px)');let phone=!!mediaQuery?.matches,visibleCount=phone?1:Math.min(3,count),resizeObserver=null,menuOpen=false;
 let current=options.editing?Math.max(0,content.items.findIndex(item=>item.id===saved)):Math.max(0,Math.min(count-1,Number.isInteger(options.resumeIndex)?options.resumeIndex:0)),start=Math.max(0,Math.min(current,count-visibleCount)),timer=null,observer=null,cleanup=null,visible=typeof IntersectionObserver!=='function';
 if(options.editing&&options.authorItemId)authorSelections.set(content,content.items[current].id);
 const visited=new Set(options.visited||[]),identity='tabs-'+crypto.randomUUID(),root=el('div',{class:'etp-tabs etp-'+content.placement}),viewport=el('div',{class:'etp-tab-viewport'}),track=el('div',{class:'etp-tab-track',role:'tablist','aria-label':'Разделы материала','aria-orientation':content.placement==='left'?'vertical':'horizontal',style:{'--visible-tabs':visibleCount}}),panel=el('div',{class:'etp-panel',role:'tabpanel',id:identity+'-panel',tabindex:'0'}),anchor=el('span',{class:'etp-study-anchor','aria-hidden':'true'}),body=el('div',{class:'etp-panel-body'});
 const previous=el('button',{type:'button',class:'etp-scroll-arrow','aria-label':'Предыдущие вкладки',onclick:()=>{if(phone)activate(current-1);else{start=Math.max(0,start-1);paintHeaders();}}},'←'),next=el('button',{type:'button',class:'etp-scroll-arrow','aria-label':'Следующие вкладки',onclick:()=>{if(phone)activate(current+1);else{start=Math.min(count-visibleCount,start+1);paintHeaders();}}},'→');
 const tabs=content.items.map((item,index)=>{
  const seen=el('span',{class:'etp-tab-seen','aria-label':'Просмотрено'},'✓');seen.hidden=!options.required||!visited.has(index);
  return el('button',{type:'button',class:'etp-tab',role:'tab',id:identity+'-'+index,'data-tab-index':index,'aria-controls':identity+'-panel',title:item.title,onclick:()=>activate(index)},el('span',{class:'etp-tab-label'},item.title),seen);
 });track.append(...tabs);viewport.append(track);
 const navigation=el('div',{class:'etp-navigation'},previous,viewport,next),counter=el('div',{class:'etp-mobile-counter','aria-live':'polite'}),mobileTitle=el('span',{class:'etp-mobile-title'}),mobileTrigger=el('button',{type:'button',class:'etp-mobile-trigger','aria-expanded':'false','aria-controls':identity+'-choices',onclick:()=>setMenu(!menuOpen)},mobileTitle,el('span',{'aria-hidden':'true'},'⌄')),mobileList=el('div',{class:'etp-mobile-choices',id:identity+'-choices','aria-label':'Выбор вкладки',hidden:''});
 const choices=content.items.map((item,index)=>el('button',{type:'button',class:'etp-mobile-choice','aria-controls':identity+'-panel',onclick:()=>{activate(index);mobileTrigger.focus({preventScroll:true});}},el('span',{class:'etp-mobile-choice-title'},item.title),el('span',{class:'etp-mobile-choice-seen','aria-label':'Просмотрено'},'✓')));mobileList.append(...choices);
 const mobilePicker=el('div',{class:'etp-mobile-picker'},mobileTrigger,mobileList),nextTitle=el('span',{class:'etp-next-title'}),nextTab=el('button',{type:'button',class:'etp-next-tab',onclick:()=>{activate(current+1);(mobilePicker.hidden?navigation:mobilePicker).scrollIntoView?.({block:'start',behavior:globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches?'instant':'smooth'});}},el('span',{},'Следующая вкладка →'),nextTitle);
 panel.append(anchor,body);root.append(navigation,mobilePicker,counter,panel,nextTab);
 function setMenu(open){menuOpen=phone&&content.placement==='left'&&open;mobileList.hidden=!menuOpen;mobileTrigger.setAttribute('aria-expanded',String(menuOpen));}
 function updateResponsive(){
  const width=root.getBoundingClientRect?.().width||root.clientWidth||0,nextPhone=!!mediaQuery?.matches||!!root.closest?.('.preview-mobile,.player-phone')||width>0&&width<=500;
  if(phone===nextPhone)return;phone=nextPhone;visibleCount=phone?1:Math.min(3,count);start=phone?current:Math.max(0,Math.min(current,count-visibleCount));setMenu(false);paintHeaders();
 }

 function paintHeaders(){
  const horizontal=content.placement==='top';root.classList.toggle('etp-phone',phone);navigation.hidden=phone&&!horizontal;mobilePicker.hidden=!phone||horizontal;counter.hidden=!phone;counter.textContent=`${current+1} из ${count}`;nextTab.hidden=!phone||current===count-1;nextTitle.textContent=content.items[current+1]?.title||'';
  mobileTitle.textContent=content.items[current].title+(options.required&&visited.has(current)?' ✓':'');mobileTrigger.setAttribute('aria-label','Выбрать вкладку: '+content.items[current].title);track.style.setProperty('--visible-tabs',String(visibleCount));
  previous.setAttribute('aria-label',phone?'Предыдущая вкладка':'Предыдущие вкладки');next.setAttribute('aria-label',phone?'Следующая вкладка':'Следующие вкладки');
  previous.hidden=next.hidden=!horizontal||count<=(phone?1:3);previous.disabled=phone?current===0:start===0;next.disabled=phone?current===count-1:start>=count-visibleCount;
  choices.forEach((choice,index)=>{choice.children[0].textContent=content.items[index].title;choice.setAttribute('aria-pressed',String(index===current));choice.classList.toggle('is-active',index===current);choice.children[1].hidden=!options.required||!visited.has(index);});
  track.style.transform=horizontal?`translateX(${-start*100/visibleCount}%)`:'';
  tabs.forEach((tab,index)=>{tab.children[0].textContent=content.items[index].title;tab.setAttribute('title',content.items[index].title);const active=index===current;tab.classList.toggle('is-active',active);tab.setAttribute('aria-selected',String(active));tab.setAttribute('tabindex',(active&&(!horizontal||index>=start&&index<start+visibleCount)||horizontal&&(current<start||current>=start+visibleCount)&&index===start)?'0':'-1');tab.setAttribute('aria-label',content.items[index].title+(options.required&&visited.has(index)?' — просмотрено':''));tab.inert=phone&&!horizontal||horizontal&&(index<start||index>=start+visibleCount);tab.children[1].hidden=!options.required||!visited.has(index);});
  if(!horizontal&&!phone&&root.isConnected&&tabs[current].getBoundingClientRect&&viewport.getBoundingClientRect){const rect=tabs[current].getBoundingClientRect(),bounds=viewport.getBoundingClientRect();if(rect.top<bounds.top)viewport.scrollTop-=bounds.top-rect.top;else if(rect.bottom>bounds.bottom)viewport.scrollTop+=rect.bottom-bounds.bottom;}
 }
 function armVisit(){
  clearTimeout(timer);if(!options.required||options.editing||!visible||document.visibilityState==='hidden'||visited.has(current))return;
  const index=current;timer=setTimeout(()=>{if(!root.isConnected||!visible||current!==index||document.visibilityState==='hidden')return;visited.add(index);paintHeaders();options.onVisit?.(index);},STUDY_OPEN_DELAY);
 }
 function paintBody(){
  const item=content.items[current];body.replaceChildren();panel.setAttribute('aria-labelledby',identity+'-'+current);panel.dataset.itemId=item.id||String(current);
  if(options.editing){
   const tools=el('div',{class:'etp-author-tools'},el('span',{},'Вкладка '+(current+1)),el('button',{type:'button',class:'accordion-author-button','aria-label':'Копировать вкладку со всем содержимым',onclick:()=>{if(duplicateAccordionItem(content,current)){authorSelections.set(content,content.items[current+1].id);options.onAccordionEdit?.();}}},'⧉ Копировать вкладку'),deleteControl('Удалить вкладку',()=>options.onRemoveUnit?.('items',current)));
   body.append(tools,textElement('h3',item.title,item.rich?.title,`items.${current}.title`,true));
  }
  body.append(renderParts(item,current,options));body.classList.remove('etp-enter');void body.offsetWidth;body.classList.add('etp-enter');armVisit();
 }
 function activate(index,focus=false){
  if(index<0||index>=count)return;setMenu(false);clearTimeout(timer);const changed=current!==index;current=index;if(options.editing)authorSelections.set(content,content.items[index].id);
  if(phone)start=current;else if(current<start)start=current;else if(current>=start+visibleCount)start=current-visibleCount+1;
  paintHeaders();if(changed)paintBody();else armVisit();if(options.editing)options.onAuthorSelect?.({itemId:content.items[current].id});if(focus)tabs[index].focus({preventScroll:true});
 }
 track.addEventListener('keydown',event=>{
  const vertical=content.placement==='left',delta=event.key===(vertical?'ArrowDown':'ArrowRight')?1:event.key===(vertical?'ArrowUp':'ArrowLeft')?-1:0;
  if(!delta&&!['Home','End'].includes(event.key))return;event.preventDefault();activate(event.key==='Home'?0:event.key==='End'?count-1:(current+delta+count)%count,true);
 });
 root.addEventListener('input',event=>{if(/^items\.\d+\.title$/.test(event.target.closest?.('[data-rich-path]')?.dataset.richPath||''))queueMicrotask(paintHeaders);});
 root.addEventListener('keydown',event=>{if(event.key==='Escape'&&menuOpen){event.preventDefault();event.stopPropagation?.();setMenu(false);mobileTrigger.focus({preventScroll:true});}});
 const outside=event=>{if(menuOpen&&!root.contains(event.target))setMenu(false);};
 const visibilityChanged=()=>{if(document.visibilityState==='hidden')clearTimeout(timer);else armVisit();};
 paintHeaders();paintBody();
 queueMicrotask(()=>{
  if(!root.isConnected)return;updateResponsive();paintHeaders();
  mediaQuery?.addEventListener?.('change',updateResponsive);if(typeof ResizeObserver==='function'){resizeObserver=new ResizeObserver(updateResponsive);resizeObserver.observe(root);}
  document.addEventListener?.('pointerdown',outside);
  if(options.required&&!options.editing&&typeof IntersectionObserver==='function'){observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);if(visible)armVisit();else clearTimeout(timer);},{threshold:0});observer.observe(anchor);}
  document.addEventListener?.('visibilitychange',visibilityChanged);
  if(typeof MutationObserver==='function'){cleanup=new MutationObserver(()=>{if(!root.isConnected){clearTimeout(timer);observer?.disconnect();resizeObserver?.disconnect();mediaQuery?.removeEventListener?.('change',updateResponsive);document.removeEventListener?.('pointerdown',outside);document.removeEventListener?.('visibilitychange',visibilityChanged);cleanup.disconnect();}});cleanup.observe(document.body,{childList:true,subtree:true});}
 });return root;
}
