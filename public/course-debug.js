import {el} from './dom.js?v=nested-lists-55';
import {courseImage} from './media-viewer.js?v=nested-lists-55';
import {createDebugSequence} from './debug-keyboard.js';
import {debugAssessment,debugAnswer,debugKeyRows,describeDebugAnswer} from './debug-assessment.js';
const instances=new Set();
export function installCourseDebug({root,content,course,progress,onUnlock,onNavigate,transport}){
 const doc=root.ownerDocument||document,instance={root};instances.add(instance);let panel=null,body=null,remembered=null,unsubscribe=null,queued=false,destroyed=false,showLog=false,message='',signature='',lmsUpdate=null;
 const available=()=>[...content.querySelectorAll('.check-test')].filter(n=>debugAssessment(n));
 function current(){const all=available(),view=content.getBoundingClientRect(),height=n=>{const r=n.getBoundingClientRect();return Math.max(0,Math.min(r.bottom,view.bottom)-Math.max(r.top,view.top));};if(remembered?.isConnected&&all.includes(remembered)&&height(remembered)>0)return remembered;return all.filter(n=>height(n)>0).sort((a,b)=>height(b)-height(a))[0]||null;}
 function button(label,run,disabled=false){const b=el('button',{type:'button',class:'course-debug-button',onclick:()=>{try{run();}catch(e){message=e.message;refresh();}}},label);b.disabled=disabled;return b;}
 const text=(label,value)=>el('div',{class:'course-debug-value'},el('span',{},label),el('strong',{},String(value??'—')));
 function paint(){
  queued=false;if(!panel||destroyed)return;const node=current(),controller=debugAssessment(node),context=controller?.context(),diagnostics=transport?.inspect(),all=available();
  const nextSignature=JSON.stringify([progress.current,progress.accessUnlocked,[...content.querySelectorAll('.trainer-player')].map(n=>n.trainerDebug?.()),[...content.querySelectorAll('.simulation-player')].map(n=>n.simulationDebug?.()),context,!!diagnostics,message,all.map(n=>debugAssessment(n).context().title)]);if(nextSignature===signature){lmsUpdate?.(diagnostics);return;}signature=nextSignature;
  const top=body.scrollTop;body.replaceChildren();
  const chapters=el('select',{'aria-label':'Глава для отладки',onchange:event=>{remembered=null;onNavigate(Number(event.target.value));refresh();}},...course.chapters.map((chapter,i)=>{const option=el('option',{value:String(i)},(i+1)+'. '+chapter.title);option.disabled=!progress.canOpen(i);return option;}));chapters.value=String(progress.current);
  body.append(el('section',{},el('h3',{},'Прохождение'),chapters,button(progress.accessUnlocked?'Всё открыто в этой попытке':'Открыть всё в рамках прохождения',()=>{onUnlock();message='Ограничения доступа сняты. Фактические ответы и баллы тестов сохранены.';refresh();},progress.accessUnlocked)));
  const trainers=el('section',{},el('h3',{},'Диалоговые тренажёры'));for(const node of content.querySelectorAll('.trainer-player')){const d=node.trainerDebug?.();if(!d)continue;trainers.append(el('h4',{},d.title+' · '+d.card),el('p',{},`${d.score} / ${d.total} · проходной ${d.passScore}`));for(const a of d.answers)trainers.append(el('div',{class:'course-debug-answer course-debug-dialogue-answer '+(a.points>0?'is-correct':'is-incorrect')},`${a.text}: ${a.points>0?'+':''}${a.points} баллов${a.collected?' · уже начислены':''}`));}body.append(trainers);
  const simulations=el('section',{},el('h3',{},'Симуляции ПО'));for(const node of content.querySelectorAll('.simulation-player')){const d=node.simulationDebug?.();if(!d)continue;simulations.append(el('h4',{},d.title+' · '+d.slide),el('p',{},d.mode==='practice'?`${d.score} / ${d.total} · проходной ${d.passScore}`:'Теория без баллов'),el('p',{},'Правильные активные области выделены пунктирной обводкой на слайде.'));}body.append(simulations);
  const test=el('section',{},el('h3',{},'Текущий тест'));
  if(all.length>1){const select=el('select',{'aria-label':'Тест для отладки',onchange:event=>{remembered=all[Number(event.target.value)];remembered.scrollIntoView({block:'center',behavior:'auto'});signature='';refresh();}},...all.map((n,i)=>el('option',{value:String(i)},debugAssessment(n).context().title||'Тест '+(i+1))));select.value=String(all.indexOf(node));test.append(select);}
  if(!context)test.append(el('p',{},'Прокрутите курс к нужному тесту или нажмите на него.'));
  else {
   test.append(el('p',{class:'course-debug-test-name'},context.title));
   if(!context.question)test.append(el('p',{},!context.started?'Нажмите «Приступить» в тесте.':context.result?'Результат: '+context.result.percent+'% · '+(context.result.passed?'Сдал':'Есть замечания'):'Тест завершён.'));
   else {const q=context.question,wrong=debugAnswer(q,false);test.append(el('p',{class:'course-debug-question'},'Вопрос '+(context.index+1)+' / '+context.total+': '+q.prompt));
    const key=el('div',{class:'course-debug-key'},el('h4',{},'Правильное решение'));
    for(const row of debugKeyRows(q)){const item=el('div',{class:'course-debug-answer '+(row.correct?'is-correct':'is-incorrect')},el('span',{},row.correct?'✓':'✕'),el('span',{},row.text));for(const src of row.images||[])item.append(courseImage({src,alt:row.text,caption:''}));key.append(item);}test.append(key);
    if(!['single','multiple','short-answer'].includes(q.type))test.append(el('p',{class:'course-debug-note'},q.type==='sorting'?'Другая раскладка неверна. Порядок внутри группы не учитывается.':'Остальные сочетания неверны.'));
    if(q.type==='short-answer')test.append(el('p',{class:'course-debug-note'},'Остальные значения неверны. Регистр и повторяющиеся пробелы не учитываются.'));
    test.append(button('Выбрать правильные ответы',()=>{if(controller.select(true))message='Правильный ответ выбран. Нажмите «Ответить» в самом тесте.';else message='Не удалось выбрать ответ.';refresh();},context.answered||debugAnswer(q,true)===null),button('Выбрать неправильные ответы',()=>{if(controller.select(false))message='Неверный ответ выбран. Нажмите «Ответить» в самом тесте.';else message='Полный неверный ответ для этого вопроса невозможен.';refresh();},context.answered||wrong===null));
    if(context.answered)test.append(el('p',{},'Ответ уже отправлен. Перейдите к следующему вопросу.'));else if(wrong===null)test.append(el('p',{},'Неверный ответ невозможен с данным набором слов: добавьте отличающийся лишний вариант в редакторе.'));
    else if(!['single','multiple'].includes(q.type))test.append(el('details',{},el('summary',{},'Неверный пример'),el('ul',{},...describeDebugAnswer(q,wrong).map(line=>el('li',{},line)))));
   }
  }body.append(test);
  const lms=el('section',{},el('h3',{},'SCORM · LMS'));lmsUpdate=null;
  if(!diagnostics)lms.append(el('p',{},'Соединения с LMS нет. Ручная отправка доступна при запуске SCORM в LMS.'));
  else {
   const fields=['Сессия','cmi.completion_status','cmi.success_status','cmi.score.raw','cmi.score.scaled','Последний Commit','Ошибок API'],slots=new Map();let currentDiagnostics=diagnostics;
   for(const field of fields){const row=text(field,'—');slots.set(field,row.querySelector('strong'));lms.append(row);}
   if(diagnostics.review)lms.append(el('p',{},'LMS открыла курс только для просмотра. Изменение результатов недоступно.'));
   const passed=button('Отправить Passed',()=>send('passed')),complete=button('Отправить Complete',()=>send('completed'));lms.append(passed,complete);
   const summary=el('summary',{},'Журнал SCORM'),log=el('details',{},summary),pre=el('pre',{class:'course-debug-log'});log.open=showLog;log.addEventListener('toggle',()=>{if(log.isConnected)showLog=log.open;});log.append(pre);lms.append(log,button('Скопировать журнал',async()=>{try{await navigator.clipboard.writeText(JSON.stringify(currentDiagnostics,null,2));message='Журнал скопирован.';}catch{message='Браузер не разрешил копирование журнала.';}refresh();}));
   lmsUpdate=d=>{if(!d)return;currentDiagnostics=d;const values={'Сессия':d.active?'Открыта':'Закрыта','cmi.completion_status':d.values['cmi.completion_status']||'—','cmi.success_status':d.values['cmi.success_status']||'—','cmi.score.raw':d.values['cmi.score.raw']||'—','cmi.score.scaled':d.values['cmi.score.scaled']||'—','Последний Commit':d.lastCommit?(d.lastCommit.ok?'Подтверждён LMS':'Ошибка сохранения'):'Ещё не отправлен','Ошибок API':d.failures};for(const [field,value]of Object.entries(values))slots.get(field).textContent=String(value);passed.disabled=complete.disabled=!d.writable;summary.textContent='Журнал SCORM · '+d.events.length;pre.textContent=d.events.map(e=>e.time.slice(11,23)+' '+(e.ok?'✓':'✕')+' '+e.action+(e.field?' '+e.field+' = '+e.value:'')+(e.code&&e.code!=='0'?' ['+e.code+']':'')+(e.detail?' · '+e.detail:'')).join('\n')||'Записей пока нет.';};
   lmsUpdate(diagnostics);
  }body.append(lms);if(message)body.append(el('p',{class:'course-debug-message',role:'status'},message));body.scrollTop=top;
 }
 function send(kind){const ok=transport?.sendStatus(kind);message=ok?'LMS подтвердила сохранение '+(kind==='passed'?'Passed':'Complete')+' через Commit.':'Сохранение не подтверждено. Проверьте журнал SCORM.';refresh();}
 function refresh(){if(!panel||queued||destroyed)return;queued=true;queueMicrotask(paint);}
 function close(){root.classList.remove('course-debug-active');unsubscribe?.();unsubscribe=null;panel?.remove();panel=null;body=null;signature='';}
 function toggle(){if(panel){close();return;}body=el('div',{class:'course-debug-body'});panel=el('aside',{class:'course-debug-panel',role:'complementary','aria-label':'Отладка курса'},el('header',{},el('h2',{},'Отладка курса'),el('button',{type:'button','aria-label':'Закрыть панель отладки',onclick:close},'×')),body);root.classList.add('course-debug-active');root.append(panel);unsubscribe=transport?.subscribe(refresh);signature='';paint();}
 const sequence=createDebugSequence({onMatch:toggle});
 function key(event){if(destroyed||!root.isConnected)return;const players=[...instances].filter(i=>i.root.isConnected&&(!i.root.getClientRects||i.root.getClientRects().length)),target=event.target?.closest?.('.course-player'),selected=target?players.find(i=>i.root===target):players.at(-1);if(selected!==instance)return;sequence(event);}
 function choose(event){const node=event.target?.closest?.('.check-test');if(node){remembered=node;signature='';refresh();}}
 const frameToggle=event=>{event.stopPropagation();toggle();};root.addEventListener('course-studio:debug-toggle',frameToggle);
 doc.addEventListener?.('keydown',key,true);root.addEventListener('pointerdown',choose,true);root.addEventListener('focusin',choose,true);content.addEventListener('scroll',refresh,{passive:true});root.addEventListener('trainer-change',refresh);
 return {refresh,destroy(){destroyed=true;root.removeEventListener('trainer-change',refresh);close();instances.delete(instance);root.removeEventListener?.('course-studio:debug-toggle',frameToggle);doc.removeEventListener?.('keydown',key,true);root.removeEventListener?.('pointerdown',choose,true);root.removeEventListener?.('focusin',choose,true);content.removeEventListener('scroll',refresh);}};
}
