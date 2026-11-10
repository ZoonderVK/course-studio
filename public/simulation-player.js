import {el} from './dom.js';
import {resolveMedia} from './media-viewer.js';
import {simulationState,simulationResult,simulationClickableTypes,simulationTargets,simulationHasCorrect,advanceSimulation,missSimulation} from './simulation-model.js';
const svgTag=(tag,attrs={})=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
export function simulationImage(src,alt='Скриншот',{lazy=false}={}){const img=el('img',{class:'simulation-image',alt,draggable:'false',decoding:'async',...(lazy?{loading:'lazy'}:{})});if(src)resolveMedia(src).then(media=>{const release=()=>media.release();img.addEventListener('load',release,{once:true});img.addEventListener('error',release,{once:true});img.src=media.url;}).catch(()=>{img.alt='Не удалось открыть скриншот';});return img;}
export function positionSimulationElement(node,e,s){Object.assign(node.style,{left:100*e.x/s.width+'%',top:100*e.y/s.height+'%',width:100*e.width/s.width+'%',height:100*e.height/s.height+'%',borderRadius:e.radius+'px',borderWidth:e.borderWidth+'px',borderColor:e.borderColor,color:e.color,textAlign:e.align});node.style.setProperty('--sim-fill',e.fill);node.style.setProperty('--sim-font',String(e.fontSize));node.style.setProperty('--sim-border',e.borderColor);node.style.setProperty('--sim-tail-offset',e.tailOffset+'%');}
export function simulationSurface(slide,{editing=false,selectedId,onSelect=()=>{},onAction=()=>{},onMiss=()=>{}}={}){
 const surface=el('div',{class:'simulation-surface'+(editing?' is-editing':''),style:{width:slide.width+'px',aspectRatio:slide.width+'/'+slide.height,'--sim-width':slide.width},'data-slide-id':slide.id});
 if(slide.src)surface.append(simulationImage(slide.src,slide.title));else surface.append(el('div',{class:'simulation-no-image'},'Добавьте скриншот'));
 const spots=slide.elements.filter(e=>e.type==='spotlight');if(spots.length){const maskId='sim-mask-'+crypto.randomUUID(),svg=svgTag('svg',{class:'simulation-shade',viewBox:`0 0 ${slide.width} ${slide.height}`,preserveAspectRatio:'none','aria-hidden':'true'}),defs=svgTag('defs'),mask=svgTag('mask',{id:maskId,maskUnits:'userSpaceOnUse',x:0,y:0,width:slide.width,height:slide.height});mask.append(svgTag('rect',{x:0,y:0,width:slide.width,height:slide.height,fill:'white'}));for(const e of spots)mask.append(svgTag('rect',{x:e.x,y:e.y,width:e.width,height:e.height,rx:e.radius,fill:'black','data-mask-element-id':e.id}));defs.append(mask);svg.append(defs,svgTag('rect',{x:0,y:0,width:slide.width,height:slide.height,fill:slide.shade.color,opacity:slide.shade.opacity/100,mask:`url(#${maskId})`}));surface.append(svg);}
 for(const e of slide.elements){if(e.type==='spotlight'&&!editing&&!e.clickable)continue;const active=!editing&&e.clickable&&simulationClickableTypes.includes(e.type),node=el(active?'button':'div',{class:'simulation-element simulation-'+e.type+(e.id===selectedId?' is-selected':''),...(active?{type:'button','aria-label':e.text||'Область нажатия'}:{}),...(editing?{tabindex:'0',role:'button','aria-label':e.text||'Выбрать элемент'}:{}),...(active?{'data-simulation-correct':String(e.correct&&e.action.type!=='error')}:{}),'data-element-id':e.id,'data-tail':e.type==='bubble'?e.tail:'none'});positionSimulationElement(node,e,slide);
  if(['bubble','button'].includes(e.type))node.append(el('span',{class:'simulation-element-text'},e.text));
  if(e.type==='bubble'&&e.tail!=='none'){const tail=svgTag('svg',{class:'simulation-tail',viewBox:'0 0 24 24','aria-hidden':'true'});tail.append(svgTag('path',{d:'M 1 1 L 23 12 L 1 23 Z',fill:e.fill}),svgTag('path',{d:'M 1 1 L 23 12 L 1 23',fill:'none',stroke:e.borderColor,'stroke-width':e.borderWidth}));node.append(tail);}
  if(editing){node.addEventListener('click',event=>{event.stopPropagation();onSelect(e.id);});node.addEventListener('keydown',event=>{if(event.target!==node)return;if(['Enter',' '].includes(event.key)){event.preventDefault();onSelect(e.id);}});if(e.id===selectedId)node.append(el('span',{class:'simulation-resize','data-resize':'',title:'Изменить размер'}));}
  else if(active)node.addEventListener('click',event=>{event.stopPropagation();onAction(e.id);});else node.style.pointerEvents='none';
  surface.append(node);
 }
 surface.addEventListener('click',event=>{if(event.target.closest?.('[data-element-id]')&&editing)return;if(editing)onSelect(null);else onMiss();});return surface;
}
function fullscreenIcon(open){
 const svg=svgTag('svg',{viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});
 svg.append(svgTag('path',{d:open?'M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5':'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5'}));return svg;
}
export function renderSimulation(c,o={}){
 const root=el('div',{class:'simulation-player','aria-label':c.title,'data-zoom':'auto','data-mode':c.mode}),slot=el('div',{class:'simulation-inline-slot'}),stage=el('div',{class:'simulation-player-body'}),modal=el('dialog',{class:'simulation-fullscreen','aria-label':'Симуляция · '+c.title});
 root.append(slot,modal);slot.append(stage);
 let state=simulationState(c,o.simulationState),feedback='',zoom='auto';
 const notify=()=>{o.onSimulationState?.(state);if(simulationResult(c,state).passed)o.onVisit?.(0);};
 function leaveFullscreen(focus=true){
  if(modal.open)modal.close();if(stage.parentNode===modal)slot.append(stage);slot.style.height='';
  if(focus){paint();stage.querySelector('.simulation-fullscreen-toggle')?.focus({preventScroll:true});}
 }
 function toggleFullscreen(){
  if(modal.open){leaveFullscreen();return;}
  slot.style.height=stage.getBoundingClientRect().height+'px';modal.append(stage);
  try{modal.showModal();paint();stage.querySelector('.simulation-fullscreen-toggle')?.focus({preventScroll:true});}catch{leaveFullscreen();}
 }
 modal.addEventListener('cancel',event=>{event.preventDefault();leaveFullscreen();});
 modal.addEventListener('close',()=>{if(!modal.open&&stage.parentNode===modal)leaveFullscreen();});
 function apply(result){state=result.state;feedback=result.error||'';notify();paint(true);}
 function paint(focus=false){
  const previous=stage.querySelector('.simulation-player-viewport'),offset=previous?.dataset.slideId===state.slideId&&previous.dataset.zoom===zoom?{left:previous.scrollLeft,top:previous.scrollTop}:{left:0,top:0},result=simulationResult(c,state);
  if(result.finished&&modal.open)leaveFullscreen(false);
  stage.replaceChildren();root.dataset.zoom=zoom;
  if(!state.started){stage.append(el('section',{class:'simulation-intro'},el('p',{class:'simulation-eyebrow'},c.mode==='practice'?'Практика в программе':'Знакомство с программой'),el('h2',{},c.title),el('p',{},c.intro||'Выполняйте действия на скриншотах, чтобы пройти симуляцию.'),c.mode==='practice'?el('p',{},`Всего ${result.total} баллов · для прохождения ${c.passScore}`):null,el('button',{class:'button',type:'button',onclick:()=>{state.started=true;feedback='';notify();paint(true);}},'Начать')));return;}
  if(result.finished){stage.append(el('section',{class:'simulation-result',role:'status'},el('h2',{},result.passed?'Симуляция пройдена':'Попробуйте ещё раз'),c.mode==='practice'?el('p',{},`${result.score} из ${result.total} баллов · для прохождения ${c.passScore}`):el('p',{},'Вы дошли до конца тренажёра.'),feedback?el('p',{class:'simulation-feedback'},feedback):null,el('button',{class:'button',type:'button',onclick:()=>{state=simulationState(c,null);feedback='';notify();paint(true);}},'Начать заново')));if(focus)stage.querySelector('button')?.focus({preventScroll:true});return;}
  const slide=c.slides.find(s=>s.id===state.slideId),index=c.slides.indexOf(slide),fullscreenLabel=modal.open?'Закрыть полноэкранный просмотр':'Открыть симуляцию на весь экран';
  const controls=el('div',{class:'simulation-player-controls'},el('button',{class:'button simulation-zoom',type:'button','aria-label':zoom==='actual'?'Уместить скриншот по ширине':'Показать скриншот в масштабе 100%',onclick:()=>{zoom=zoom==='actual'?'fit':'actual';paint();}},zoom==='actual'?'По ширине':'100%'),el('button',{class:'button simulation-fullscreen-toggle',type:'button',title:fullscreenLabel,'aria-label':fullscreenLabel,'aria-expanded':String(modal.open),onclick:toggleFullscreen},fullscreenIcon(modal.open)));
  const bar=el('div',{class:'simulation-player-bar'},el('span',{class:'simulation-slide-title'},`${index+1} / ${c.slides.length} · ${slide.title}`),c.mode==='practice'?el('div',{class:'simulation-player-stats'},el('span',{},`Баллы ${result.score} / ${result.total}`),el('span',{},`Нужно ${c.passScore}`),el('span',{},`Ошибок ${(state.mistakes[slide.id]||0)} / ${slide.maxMistakes}`)):null,controls);
  const viewport=el('div',{class:'simulation-player-viewport',tabindex:'0','data-slide-id':slide.id,'data-zoom':zoom,'aria-label':'Слайд. Широкий скриншот можно прокручивать.'});viewport.append(simulationSurface(slide,{onAction:id=>apply(advanceSimulation(c,state,id)),onMiss:()=>{if(simulationTargets(slide).length)apply(missSimulation(c,state));}}));
  stage.append(bar,viewport);viewport.scrollLeft=offset.left;viewport.scrollTop=offset.top;if(feedback)stage.append(el('p',{class:'simulation-feedback',role:'alert'},feedback));
  if(!simulationTargets(slide).length||!simulationHasCorrect(slide))stage.append(el('button',{class:'button simulation-continue',type:'button',onclick:()=>apply(advanceSimulation(c,state))},index===c.slides.length-1?'Завершить':'Продолжить'));
  if(focus)viewport.focus({preventScroll:true});
 }
 root.simulationDebug=()=>{const slide=c.slides.find(s=>s.id===state.slideId);return {title:c.title,mode:c.mode,slide:slide.title,slideId:slide.id,...simulationResult(c,state),passScore:c.passScore,mistakes:state.mistakes[slide.id]||0};};
 paint();return root;
}
