import {courseVariableResolver} from './course-variables-model.js';
import {renderCourseVariables} from './course-variables-view.js';
import {syncCourseViewport} from './course-viewport.js';
import {installCourseDebug} from './course-debug.js';
import {protectCourseText} from './text-protection.js';
import {createBlockReveal} from './block-reveal.js';
import {el,renderChapter,applyTheme} from './renderer.js?v=nested-lists-55';
import {courseNavigation} from './core.js?v=nested-lists-55';
import {createStudySession} from './study.js?v=nested-lists-55';
import {createCourseProgress} from './learning-state.js?v=nested-lists-55';
export function createCoursePlayer(course,{scrollRoot,onChange=()=>{},initialIndex=0,snapshot,debugTransport,variableContext}={}){
 if(!course.chapters.length)return {element:el('div',{class:'course-player-empty'},el('h2',{},course.title),el('p',{},'Материал пока не добавлен.')),setMobile(){},snapshot:()=>null,destroy(){}};
 const options=courseNavigation(course),study=createStudySession();if(snapshot?.courseId===course.id)study.restore(snapshot.study);const progress=createCourseProgress(course,snapshot,study);
 if(options.mode==='free'&&!snapshot)progress.open(initialIndex);
 const root=el('div',{class:'course-player'}),menuId='course-menu-'+crypto.randomUUID(),menu=el('aside',{class:'course-menu',id:menuId,'aria-label':'Структура курса'}),main=el('div',{class:'course-player-main'}),content=el('div',{class:'course-player-content'}),tools=el('div',{class:'player-tools'}),backdrop=el('button',{type:'button',class:'course-menu-backdrop','aria-label':'Закрыть меню'});applyTheme(root,course.theme);
 const releaseViewport=syncCourseViewport(root);
 const releaseTextProtection=protectCourseText(root,course.protectText===true);
 const viewport=globalThis.matchMedia?.('(max-width:700px)');const isPhone=()=>mobile||!!viewport?.matches;
 let debugPanel=null,resolveVariables;
 let mobile=false,open=options.showMenu&&!viewport?.matches,observer=null,reveal=null,mutations=null,page=null,destroyed=false,queued=false,resumePosition=snapshot?.position||null,restoring=false,restoreObserver=null,restoreTimer=null;
 const toggle=el('button',{type:'button',class:'course-menu-toggle','aria-controls':menuId,onclick:()=>{open=!open;paintMenu();}},'☰ Структура курса');
 const status=el('span',{class:'player-progress-label','aria-live':'polite'});if(options.showMenu)tools.append(toggle);tools.append(status);main.append(tools,content);root.append(menu,backdrop,main);
 backdrop.addEventListener('click',()=>{open=false;paintMenu();});root.addEventListener('keydown',e=>{if(e.key==='Escape'&&isPhone()&&open){e.stopPropagation();open=false;paintMenu();toggle.focus();}});
 function paintMenu(){
  progress.syncCredits(study);const phone=isPhone();root.classList.toggle('player-phone',phone);root.classList.toggle('menu-visible',options.showMenu&&open);root.classList.toggle('has-course-menu',options.showMenu);menu.hidden=!options.showMenu;if(!open&&menu.contains?.(globalThis.document?.activeElement))toggle.focus?.();menu.inert=!open;menu.setAttribute('aria-hidden',String(!open));backdrop.hidden=!phone||!options.showMenu;backdrop.inert=!open;backdrop.setAttribute('aria-hidden',String(!open));toggle.setAttribute('aria-expanded',String(open));
  const passed=course.chapters.filter((_,i)=>progress.isCompleted(i)).length;status.textContent=`Пройдено глав: ${passed} из ${course.chapters.length}`;
  menu.replaceChildren(el('div',{class:'course-menu-heading'},el('strong',{},resolveVariables(course.title)),el('button',{type:'button',class:'course-menu-close','aria-label':'Скрыть меню',onclick:()=>{open=false;paintMenu();}},'×')),el('nav',{},...course.chapters.map((ch,i)=>{
   const locked=!progress.canOpen(i),done=progress.isCompleted(i),active=i===progress.current,fraction=progress.fraction(i,study),item=el('button',{class:'course-menu-chapter'+(active?' is-current':'')+(done?' is-complete':''),type:'button',...(locked?{disabled:''}:{}),...(active?{'aria-current':'step'}:{}),onclick:()=>go(i)},el('span',{class:'menu-chapter-symbol','aria-hidden':'true'},locked?'🔒':done?'✓':String(i+1).padStart(2,'0')),el('span',{class:'menu-chapter-copy'},el('strong',{},resolveVariables(ch.title)),el('small',{},locked?'Пока недоступна':done?(progress.isCredited(i)?'Зачтена входным тестом':'Пройдена'):active?'Изучается':'Доступна')));
   if(active&&!done)item.append(el('span',{class:'menu-chapter-progress',role:'progressbar','aria-label':'Прогресс главы','aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(Math.round(fraction*100))},el('i',{style:{width:Math.round(fraction*100)+'%'}})));return item;
  })));
  onChange(progress.current,snapshotNow());debugPanel?.refresh();
 }
 function go(index,{complete=false}={}){if(destroyed)return;resumePosition=null;stopRestore();if(complete)progress.complete(progress.current,study);if(!progress.open(index))return;if(isPhone())open=false;paint(true);}
 function finish(){if(!progress.finish(progress.current,study))return;paintMenu();for(const retry of content.querySelectorAll('[data-assessment-retry]'))retry.disabled=true;for(const button of content.querySelectorAll('.chapter-finish')){button.textContent='Курс пройден ✓';button.disabled=true;}}
 function track(){
  if(destroyed||!page)return;reveal?.refresh(page);const blocks=[...page.querySelectorAll('.course-block')];if(observer)for(const block of blocks)observer.observe(block);paintMenu();
 }
 function paint(animate=false){
  resolveVariables=courseVariableResolver(course,progress.current,variableContext);
  const substituted=new WeakSet();
  observer?.disconnect();reveal?.destroy();mutations?.disconnect();reveal=createBlockReveal({root:content,enabled:course.blockAnimation!==false});page=renderChapter(course,course.chapters[progress.current],{progress,studySession:study,onNavigate:go,onComplete:finish,onStudyChange:paintMenu,isCourseFinished:()=>progress.finished});if(animate)page.classList.add('chapter-enter');renderCourseVariables(page,resolveVariables,substituted);content.replaceChildren(page);
  if(typeof IntersectionObserver==='function')observer=new IntersectionObserver(entries=>{let changed=false;for(const entry of entries)if(entry.isIntersecting){progress.see(entry.target.dataset.blockId);observer.unobserve(entry.target);changed=true;}if(changed)paintMenu();},{root:content,threshold:.1});
  if(typeof MutationObserver==='function'){mutations=new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;if(destroyed)return;renderCourseVariables(page,resolveVariables,substituted);track();});});mutations.observe(page,{childList:true,characterData:true,subtree:true});}
  track();content.scrollTop=0;if(scrollRoot)scrollRoot.scrollTop=0;restorePosition();
 }
 function capturePosition(){if(restoring&&resumePosition)return resumePosition;const top=content.getBoundingClientRect?.().top||0,blocks=[...content.querySelectorAll('.course-block')],anchor=blocks.find(n=>n.getBoundingClientRect().bottom>top+1);return {top:Math.max(0,content.scrollTop||0),blockId:anchor?.dataset.blockId||'',offset:anchor?Math.round(anchor.getBoundingClientRect().top-top):0};}
 function snapshotNow(){return {...progress.snapshot(study),position:capturePosition()};}
 function stopRestore(){restoring=false;restoreObserver?.disconnect();restoreObserver=null;clearTimeout(restoreTimer);}
 function restorePosition(){if(!resumePosition)return;restoring=true;const apply=()=>{if(destroyed||!restoring)return;const anchor=[...content.querySelectorAll('.course-block')].find(n=>n.dataset.blockId===resumePosition.blockId);if(anchor){const top=content.getBoundingClientRect().top;content.scrollTop+=anchor.getBoundingClientRect().top-top-(Number(resumePosition.offset)||0);}else content.scrollTop=Math.max(0,Number(resumePosition.top)||0);};if(typeof requestAnimationFrame==='function')requestAnimationFrame(apply);else apply();if(typeof ResizeObserver==='function'){restoreObserver=new ResizeObserver(apply);restoreObserver.observe(page);}restoreTimer=setTimeout(stopRestore,3000);}
 function scrolled(){if(!destroyed&&!restoring)onChange(progress.current,snapshotNow());}
 content.addEventListener('scroll',scrolled,{passive:true});for(const event of ['wheel','touchstart','pointerdown'])content.addEventListener(event,stopRestore,{passive:true});
 const viewportChanged=()=>{open=options.showMenu&&!isPhone();paintMenu();};viewport?.addEventListener('change',viewportChanged);
 paint();
 debugPanel=installCourseDebug({root,content,course,progress,onNavigate:go,onUnlock(){const position=capturePosition();progress.unlockAll();resumePosition=position;paint();},transport:debugTransport});
 return {element:root,setMobile(value){if(mobile===value)return;mobile=value;open=options.showMenu&&!isPhone();paintMenu();},snapshot:snapshotNow,destroy(){destroyed=true;releaseViewport();debugPanel?.destroy();releaseTextProtection();stopRestore();content.removeEventListener('scroll',scrolled);viewport?.removeEventListener('change',viewportChanged);observer?.disconnect();reveal?.destroy();mutations?.disconnect();}};
}
