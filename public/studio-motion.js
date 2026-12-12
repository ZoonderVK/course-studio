import {el} from './dom.js?v=nested-lists-55';
import {catalogIcon} from './studio-icons.js';

export function workshopArt(){
 const card=(kind,label,...children)=>el('div',{class:'workshop-card workshop-'+kind},el('div',{class:'workshop-card-label'},catalogIcon(kind==='question'?'check-test':kind),label),...children);
 const stage=el('div',{class:'workshop-stage','aria-hidden':'true'},el('div',{class:'workshop-orbit'}),
  card('heading','Идея становится курсом',el('strong',{},'От любопытства —',el('br'),'к открытию.')),
  card('text','Каждая мысль на своём месте',el('div',{class:'workshop-lines'},el('i'),el('i'),el('i'))),
  card('image','Покажите на примере',el('div',{class:'workshop-landscape'},catalogIcon('image'),el('span',{class:'workshop-sun'}))),
  card('question','А теперь попробуем?',el('div',{class:'workshop-answer'},el('i'),el('span',{},'Найти свой подход')),el('div',{class:'workshop-answer chosen'},catalogIcon('check-test'),el('span',{},'Создать что-то новое'))));
 let frame;
 const reset=()=>{cancelAnimationFrame(frame);stage.style.removeProperty('--workshop-x');stage.style.removeProperty('--workshop-y');};
 stage.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||!matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches)return;
  cancelAnimationFrame(frame);const rect=stage.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width-.5,y=(event.clientY-rect.top)/rect.height-.5;
  frame=requestAnimationFrame(()=>{if(stage.isConnected){stage.style.setProperty('--workshop-x',x*10+'px');stage.style.setProperty('--workshop-y',y*8+'px');}});
 });
 stage.addEventListener('pointerleave',reset);return stage;
}

// This state belongs to the interface and is never written to a course document.
const arrivals=new Map();
export function noteInsertion(id){
 if(!id||arrivals.has(id))return;arrivals.set(id,performance.now()+1700);
 requestAnimationFrame(()=>paintInsertions());
 setTimeout(()=>{arrivals.delete(id);for(const node of document.querySelectorAll('.studio-arrival'))if(node.dataset.arrivalId===id){node.classList.remove('studio-arrival');delete node.dataset.arrivalId;}},1750);
}
let knownEntities=new Set();
export function rememberEntities(value){
 const ids=new Set();const visit=node=>{if(!node||typeof node!=='object')return;if(typeof node.id==='string')ids.add(node.id);for(const child of Object.values(node))visit(child);};visit(value);knownEntities=ids;
}
export function noteNewEntities(value){
 const visit=node=>{if(!node||typeof node!=='object')return;if(typeof node.id==='string'&&!knownEntities.has(node.id)){noteInsertion(node.id);return;}for(const child of Object.values(node))visit(child);};visit(value);
}
export function paintInsertions(root=document){
 for(const node of root.querySelectorAll('.canvas-delete'))if(!node.querySelector('.studio-action-label')){
  node.classList.add('studio-action-transform');
  node.removeAttribute('title');node.append(el('span',{class:'studio-action-label','aria-hidden':'true'},node.getAttribute('aria-label')));
 }
 if(!arrivals.size)return;
 for(const node of root.querySelectorAll('[data-entity-id],[data-chapter-id],[data-item-id],[data-part-id]')){
  const id=node.dataset.entityId||node.dataset.chapterId||node.dataset.itemId||node.dataset.partId,until=arrivals.get(id);
  if(until>performance.now()&&!node.classList.contains('studio-arrival')){node.classList.add('studio-arrival');node.dataset.arrivalId=id;node.style.setProperty('--arrival-duration',Math.max(1,until-performance.now())+'ms');}
 }
}

export function readEditorTabs(tabs){
 const active=tabs?.querySelector('.tab.active');
 if(!active)return null;
 const indicator=active.querySelector('.editor-tab-indicator').getBoundingClientRect();
 return {
  courseId:tabs.dataset.courseId,section:active.dataset.section,scrollLeft:tabs.scrollLeft,
  focusSection:tabs.contains(document.activeElement)?document.activeElement.dataset.section:null,
  left:indicator.left-tabs.getBoundingClientRect().left+tabs.scrollLeft,width:indicator.width,
 };
}

export function updateEditorTabs(tabs,previous,changed){
 const active=tabs.querySelector('.tab.active');
 const indicator=active.querySelector('.editor-tab-indicator');
 const sameCourse=previous?.courseId===tabs.dataset.courseId;
 const animate=changed&&matchMedia('(prefers-reduced-motion:no-preference)').matches;
 if(sameCourse){
  tabs.scrollLeft=previous.scrollLeft;
  if(previous.focusSection){
   const focused=changed?active:tabs.querySelector(`[data-section="${previous.focusSection}"]`);
   focused?.focus({preventScroll:true});
  }
 }
 const bounds=indicator.getBoundingClientRect();
 const left=bounds.left-tabs.getBoundingClientRect().left+tabs.scrollLeft;
 if(animate&&bounds.width&&previous.width){
  const style=getComputedStyle(tabs);
  const timing={duration:parseFloat(style.getPropertyValue('--studio-move')),easing:style.getPropertyValue('--studio-travel').trim()};
  indicator.animate([
   {transform:`translateX(${previous.left-left}px) scaleX(${previous.width/bounds.width})`},
   {transform:'none'},
  ],timing);
  const inactive=tabs.querySelector(`[data-section="${previous.section}"]`);
  const accent=getComputedStyle(active).color,inactiveColor=getComputedStyle(inactive).color;
  active.animate([{color:inactiveColor},{color:accent}],timing);
  inactive.animate([{color:accent},{color:inactiveColor}],timing);
 }
 if(!sameCourse||changed){
  const center=left-(tabs.clientWidth-bounds.width)/2;
  tabs.scrollTo({left:center,behavior:animate?'smooth':'instant'});
 }
}
export function librarySkeleton(label='Загружаем курсы'){
 return el('main',{class:'main studio-loading',role:'status','aria-label':label,'aria-busy':'true'},el('p',{class:'subtitle'},label+'…'),el('div',{class:'course-grid','aria-hidden':'true'},...[1,2,3].map(()=>el('div',{class:'studio-skeleton-card'},el('div',{class:'skeleton-cover'}),el('div',{class:'skeleton-line'}),el('div',{class:'skeleton-line short'})))));
}
export function showLibraryLoading(label){
 const workspace=document.querySelector('.workspace');if(!workspace)return()=>{};
 const current=[...workspace.children].filter(n=>!n.matches('.topbar')).map(n=>[n,n.hidden]),placeholder=librarySkeleton(label);
 current.forEach(([n])=>n.hidden=true);workspace.append(placeholder);
 return()=>{placeholder.remove();current.forEach(([n,hidden])=>n.hidden=hidden);};
}
