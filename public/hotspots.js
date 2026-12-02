import {inheritTextProtection} from './text-protection.js';
import {el} from './dom.js?v=nested-lists-55';
import {authorImageFile,courseImage,openLightbox} from './media-viewer.js?v=nested-lists-55';
import {newHotspot,hotspotIcons,fonts} from './core.js?v=nested-lists-55';
import {deleteControl} from './author-controls.js?v=nested-lists-55';
import {STUDY_OPEN_DELAY} from './study.js?v=nested-lists-55';
export const HOTSPOT_REVEAL_DELAY=1000;
export function hotspotPosition(clientX,clientY,rect){return {x:Math.round(Math.max(3,Math.min(97,(clientX-rect.left)/Math.max(1,rect.width)*100))*100)/100,y:Math.round(Math.max(Math.min(49,Math.max(3,3*rect.width/Math.max(1,rect.height))),Math.min(100-Math.min(49,Math.max(3,3*rect.width/Math.max(1,rect.height))),(clientY-rect.top)/Math.max(1,rect.height)*100))*100)/100};}
export function hotspotFits(points,point,aspect=1,excludeId){return points.every(other=>other.id===excludeId||Math.hypot(other.x-point.x,(other.y-point.y)*aspect)>=7);}
export function hotspotMarkerSize(points,width,height){let size=Math.min(40,width*.06);for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)size=Math.min(size,Math.hypot((points[i].x-points[j].x)*width/100,(points[i].y-points[j].y)*height/100)*.68);return Math.max(.5,size);}
let currentPopup=null;
export function renderHotspots(content,options={},textElement){
 const root=el('div',{class:'hotspot-content'}),visited=new Set(options.visited||[]),buttons=new Map(),controls=el('div',{class:'hotspot-author-controls'}),status=el('p',{class:'hotspot-status',role:'status'}),links=el('div',{class:'hotspot-point-list','aria-label':'Список буллитов'});
 let addButton=null,frame=null,loaded=false,visible=options.editing||typeof IntersectionObserver!=='function',revealed=!!options.editing,adding=false,revealTimer=null,observer=null,resizeObserver=null,cleanup=null,ownedPopup=null,drag=null,suppressClick=false;
 const reveal=()=>{if(!loaded||!visible||revealed||revealTimer)return;revealTimer=setTimeout(()=>{revealTimer=null;if(!root.isConnected||!visible)return;revealed=true;frame?.classList.add('hotspots-revealed');observer?.disconnect();},HOTSPOT_REVEAL_DELAY);};
 const ready=()=>{loaded=true;if(addButton)addButton.disabled=!frame;frame?.classList.add('hotspots-loaded');resize();reveal();};
 const figure=courseImage({...content,caption:''},{editing:true,onReady:ready,onFile:authorImageFile(options,content)});frame=figure.querySelector('.image-loader');
 if(frame){frame.classList.add('hotspot-frame');if(revealed)frame.classList.add('hotspots-revealed');frame.setAttribute('tabindex',options.editing?'0':'-1');frame.setAttribute('aria-label',options.editing?'Изображение с буллитами. Добавьте точку и нажмите на изображение.':content.alt||'Изображение с буллитами');}
 function resize(){if(!frame)return;const rect=frame.getBoundingClientRect();frame.style.setProperty('--hotspot-size',hotspotMarkerSize(content.points,rect.width,rect.height)+'px');}
 function changed(){options.onHotspotEdit?.();}
 function pointIndex(point){return content.points.indexOf(point);}
 function move(point,next){const rect=frame.getBoundingClientRect();next=hotspotPosition(rect.left+next.x/100*rect.width,rect.top+next.y/100*rect.height,rect);if(!hotspotFits(content.points,next,rect.height/Math.max(1,rect.width),point.id)){status.textContent='Слишком близко к другому буллиту. Разместите точку чуть дальше.';return false;}Object.assign(point,next);return true;}
 function place(x,y){if(content.points.length>=100){status.textContent='Максимум 100 буллитов.';return;}const rect=frame?.getBoundingClientRect(),point=newHotspot(x,y);if(!rect||!hotspotFits(content.points,point,rect.height/Math.max(1,rect.width))){status.textContent='Здесь уже есть буллит. Выберите свободное место.';return;}point.heading='Буллит '+(content.points.length+1);content.points.push(point);adding=false;changed();}
 function popup(point,anchor){
  currentPopup?.();const index=pointIndex(point);if(index<0)return;
  const titleId='hotspot-title-'+crypto.randomUUID(),panel=el('div',{class:'hotspot-popover',role:'dialog','aria-labelledby':titleId}),close=el('button',{type:'button',class:'hotspot-popup-close','aria-label':'Закрыть карточку',onclick:()=>dismiss(true)},'×');
  for(const [key,value]of Object.entries({'--surface':options.theme?.surface||'#ffffff','--ink':options.theme?.text||'#292834','--line':options.theme?.borderColor||'#ded5e8','--accent':options.theme?.accent||'#7560d3'}))panel.style.setProperty(key,value);panel.style.fontFamily=fonts[options.theme?.font]||fonts.system;
  const title=textElement('h3',point.heading||'Буллит '+(index+1),point.rich?.heading,`points.${index}.heading`,options.editing);title.id=titleId;
  panel.append(close,title,textElement('div',point.body,point.rich?.body,`points.${index}.body`,options.editing));if(options.editing)panel.append(deleteControl('Удалить буллит',()=>{content.points.splice(index,1);dismiss();changed();}));
  const releaseTextProtection=inheritTextProtection(panel,anchor);
  let timer=null,closed=false,popupObserver=null;anchor.setAttribute('aria-expanded','true');
  const position=()=>{if(closed)return;const rect=anchor.getBoundingClientRect(),width=Math.min(360,window.innerWidth-24);panel.style.width=width+'px';panel.style.left=Math.max(12,Math.min(window.innerWidth-width-12,rect.left+rect.width/2-width/2))+'px';const height=panel.offsetHeight;panel.style.top=Math.max(12,Math.min(window.innerHeight-height-12,rect.bottom+12+height<window.innerHeight?rect.bottom+12:rect.top-height-12))+'px';};
  function dismiss(focus=false){if(closed)return;closed=true;releaseTextProtection();clearTimeout(timer);popupObserver?.disconnect();panel.remove();anchor.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key);window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);if(focus&&anchor.isConnected)anchor.focus({preventScroll:true});if(currentPopup===dismiss)currentPopup=null;ownedPopup=null;}
  const outside=e=>{if(!panel.contains(e.target)&&!anchor.contains(e.target))dismiss();},key=e=>{if(e.key==='Escape'){e.preventDefault();dismiss(true);}};
  (options.editing?root:anchor.closest('dialog')||document.body).append(panel);ownedPopup=dismiss;currentPopup=dismiss;position();document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key);window.addEventListener('resize',position);window.addEventListener('scroll',position,true);
  if(typeof ResizeObserver==='function'){popupObserver=new ResizeObserver(position);popupObserver.observe(panel);}
  if(!options.editing)timer=setTimeout(()=>{if(!panel.isConnected)return;visited.add(index);for(const button of buttons.get(point.id)||[])button.classList.add('is-seen');options.onVisit?.(index);},STUDY_OPEN_DELAY);
 }
 for(const [index,point]of content.points.entries()){
  const label=point.heading||'Буллит '+(index+1),text=content.markerMode==='icons'?hotspotIcons[point.icon]:String(index+1),button=el('button',{type:'button',class:'hotspot-marker'+(visited.has(index)?' is-seen':''),'data-point-id':point.id,'aria-label':label,'aria-expanded':'false',title:options.editing?label+' · перетащите для перемещения':label,style:{left:point.x+'%',top:point.y+'%','--point-delay':Math.min(index*45,270)+'ms'},onclick:e=>{e.stopPropagation();if(suppressClick){suppressClick=false;return;}popup(point,button);}},el('span',{'aria-hidden':'true'},text),el('span',{class:'hotspot-seen','aria-hidden':'true'},'✓'));
  const link=el('button',{type:'button',class:'hotspot-point-link'+(visited.has(index)?' is-seen':''),onclick:()=>popup(point,link)},String(index+1)+'. '+label);buttons.set(point.id,[button,link]);links.append(link);frame?.append(button);
  if(options.editing){
   button.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();ownedPopup?.();button.focus({preventScroll:true});button.setPointerCapture(e.pointerId);drag={id:e.pointerId,point,button,x:e.clientX,y:e.clientY,original:{x:point.x,y:point.y},next:null,moved:false};});
   button.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;e.stopPropagation();if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3)drag.moved=true;if(!drag.moved)return;drag.next=hotspotPosition(e.clientX,e.clientY,frame.getBoundingClientRect());button.style.left=drag.next.x+'%';button.style.top=drag.next.y+'%';});
   const end=e=>{if(drag?.id!==e.pointerId)return;const value=drag;drag=null;value.button.releasePointerCapture?.(e.pointerId);if(!value.moved)return;suppressClick=true;if(value.next&&move(point,value.next)){changed();}else{button.style.left=value.original.x+'%';button.style.top=value.original.y+'%';}};
   button.addEventListener('pointerup',end);button.addEventListener('pointercancel',e=>{if(drag?.id!==e.pointerId)return;button.style.left=drag.original.x+'%';button.style.top=drag.original.y+'%';drag=null;});
   button.addEventListener('keydown',e=>{if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();content.points.splice(index,1);changed();return;}if(e.key==='Escape'&&drag){button.style.left=drag.original.x+'%';button.style.top=drag.original.y+'%';drag=null;return;}if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopPropagation();const step=e.shiftKey?5:1,next={x:Math.max(3,Math.min(97,point.x+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0))),y:Math.max(3,Math.min(97,point.y+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0)))};if(move(point,next)){changed();requestAnimationFrame(()=>document.querySelector('[data-point-id="'+point.id+'"]')?.focus({preventScroll:true}));}});
  }
 }
 if(content.caption||options.editing)figure.append(textElement('figcaption',content.caption,content.rich?.caption,'caption',options.editing));
 const layout=['left','right'].includes(content.layout)?el('div',{class:'image-text image-text-'+content.layout,style:{'--image-width':content.imageWidth+'%'}},figure,textElement('div',content.body,content.rich?.body,'body',options.editing)):figure;
 root.append(layout);
 if(options.editing){addButton=el('button',{type:'button',class:'button',disabled:!frame||!loaded?'':undefined,onclick:()=>{adding=!adding;frame.classList.toggle('is-placing',adding);status.textContent=adding?'Нажмите на свободное место изображения. Esc — отмена.':'Добавление отменено.';if(adding)frame.focus({preventScroll:true});}},'+ Добавить буллит');controls.append(addButton);root.append(controls,status,links);
  frame?.addEventListener('click',e=>{if(!adding||e.target.closest('button'))return;e.stopPropagation();const p=hotspotPosition(e.clientX,e.clientY,frame.getBoundingClientRect());place(p.x,p.y);});
  frame?.addEventListener('keydown',e=>{if(e.target!==frame)return;if(e.key==='Escape'){adding=false;frame.classList.remove('is-placing');status.textContent='Добавление отменено.';}if(adding&&e.key==='Enter'){e.preventDefault();for(const [x,y]of [[50,50],[20,20],[80,20],[20,80],[80,80],[50,20],[50,80]]){const rect=frame.getBoundingClientRect();if(hotspotFits(content.points,{x,y},rect.height/Math.max(1,rect.width))){place(x,y);break;}}}});
 }else{root.append(el('p',{class:'hotspot-help'},'Нажмите на буллиты, чтобы узнать подробности'),links);if(content.src)root.append(el('button',{type:'button',class:'hotspot-zoom',onclick:()=>openLightbox(content.src,content.alt)},'Увеличить изображение'));}
 if(frame&&typeof ResizeObserver==='function'){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(frame);}
 if(frame&&!options.editing&&typeof IntersectionObserver==='function'){observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(!visible){clearTimeout(revealTimer);revealTimer=null;}else reveal();},{threshold:0});observer.observe(frame);}
 if(typeof MutationObserver==='function'){cleanup=new MutationObserver(()=>{if(root.isConnected)return;clearTimeout(revealTimer);observer?.disconnect();resizeObserver?.disconnect();ownedPopup?.();cleanup.disconnect();});cleanup.observe(document.body,{childList:true,subtree:true});}
 return root;
}
