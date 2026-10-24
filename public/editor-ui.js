export function readSidebarPreference(storage){try{return storage?.getItem('course-studio:sidebar')==='collapsed';}catch{return false;}}
export function writeSidebarPreference(storage,collapsed){try{storage?.setItem('course-studio:sidebar',collapsed?'collapsed':'expanded');}catch{}}
// Stable IDs keep chapter contents and the selected chapter attached to the same entities.
export function reorderChapter(items,sourceId,targetId,placement='before'){
 if(sourceId===targetId||!['before','after'].includes(placement))return false;
 const from=items.findIndex(i=>i.id===sourceId),target=items.findIndex(i=>i.id===targetId);if(from<0||target<0)return false;
 let to=target+(placement==='after'?1:0);if(from<to)to--;if(from===to)return false;
 const [chapter]=items.splice(from,1);items.splice(to,0,chapter);return true;
}
export function bindChapterDrag(list,onMove,{rowSelector='.chapter-row',handleSelector='.chapter-drag',idKey='chapterId',scrollElement=null,directChildren=false,grid=false}={}){
 let drag=null,frame=null;
 const rows=()=>[...list.querySelectorAll(rowSelector)].filter(row=>!directChildren||row.parentElement===list);
 function targetAt(x,y){
  const bounds=list.getBoundingClientRect();if(x<bounds.left-30||x>bounds.right+30||y<bounds.top-30||y>bounds.bottom+30)return null;
  const ordered=rows();if(!ordered.length)return null;
  if(grid){
   const measured=ordered.map(row=>({row,rect:row.getBoundingClientRect()}));
   // Hit-test both axes: neighbouring cards share a row on wide screens.
   const hit=measured.find(({rect})=>x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom)||measured.reduce((best,item)=>{
    const distance=({rect})=>Math.hypot(Math.max(rect.left-x,0,x-rect.right),Math.max(rect.top-y,0,y-rect.bottom));return !best||distance(item)<distance(best)?item:best;
   },null);
   const {row,rect}=hit,horizontal=measured.some(other=>other.row!==row&&Math.abs(other.rect.top-rect.top)<3);
   return {row,id:row.dataset[idKey],placement:(horizontal?x<rect.left+rect.width/2:y<rect.top+rect.height/2)?'before':'after'};
  }
  const row=ordered.find(r=>y<r.getBoundingClientRect().bottom)||ordered.at(-1),rect=row.getBoundingClientRect();
  return {row,id:row.dataset[idKey],placement:y<rect.top+rect.height/2?'before':'after'};
 }
 function indicate(){
  for(const row of rows())row.classList.remove('drop-before','drop-after');
  drag.target=targetAt(drag.x,drag.y);
  if(drag.target&&drag.target.id!==drag.id)drag.target.row.classList.add('drop-'+drag.target.placement);
 }
 function autoScroll(){
  frame=null;if(!drag?.active)return;
  const bounds=scrollElement?.getBoundingClientRect(),top=bounds?.top||0,bottom=bounds?.bottom||window.innerHeight,edge=60,delta=drag.y<top+edge?-12:drag.y>bottom-edge?12:0;
  if(delta){(scrollElement||window).scrollBy(0,delta);indicate();}frame=requestAnimationFrame(autoScroll);
 }
 function finish(cancel=false){
  if(!drag)return;const saved=drag;drag=null;
  if(frame!==null)cancelAnimationFrame(frame);frame=null;
  list.classList.remove('is-reordering');for(const row of rows())row.classList.remove('is-dragging','drop-before','drop-after');
  saved.handle.setAttribute('aria-pressed','false');try{saved.handle.releasePointerCapture(saved.pointerId);}catch{}
  if(!cancel&&saved.active&&saved.target)onMove(saved.id,saved.target.id,saved.target.placement);
 }
 list.addEventListener('pointerdown',e=>{
  const handle=e.target.closest?.(handleSelector);if(!handle||e.button!==0||e.isPrimary===false||drag)return;
  const row=handle.closest(rowSelector);if(!row||!list.contains(row)||!rows().includes(row))return;
  drag={id:row.dataset[idKey],row,handle,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,active:false,target:null};
  handle.setPointerCapture(e.pointerId);handle.focus({preventScroll:true});
 });
 list.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.pointerId)return;drag.x=e.clientX;drag.y=e.clientY;
  if(!drag.active&&Math.hypot(drag.x-drag.startX,drag.y-drag.startY)<5)return;
  if(!drag.active){drag.active=true;drag.row.classList.add('is-dragging');list.classList.add('is-reordering');drag.handle.setAttribute('aria-pressed','true');frame=requestAnimationFrame(autoScroll);}
  e.preventDefault();indicate();
 });
 list.addEventListener('pointerup',e=>{if(drag&&e.pointerId===drag.pointerId)finish();});
 list.addEventListener('pointercancel',e=>{if(drag&&e.pointerId===drag.pointerId)finish(true);});
 list.addEventListener('lostpointercapture',()=>{if(drag)finish(true);});
 list.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag){e.preventDefault();finish(true);}});
}
