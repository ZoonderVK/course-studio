import {loadingIndicator} from './loading-indicator.js';
import {applyTheme} from './renderer.js?v=nested-lists-55';
import {createCoursePlayer} from './course-player.js?v=nested-lists-55';
import {findScormAPI,createScormAPI} from './scorm-api.js';
import {createScormReporter} from './scorm-reporting.js';
import {encodeSuspend,decodeSuspend} from './suspend-codec.js';
import {contentStamp} from './learning-state.js?v=nested-lists-55';
import {el,removeDialog} from './dom.js?v=nested-lists-55';
if(!crypto.randomUUID)crypto.randomUUID=()=> '10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const data=window.COURSE_STUDIO_PACKAGE,{course,settings}=data,host=document.querySelector('#course-root'),notice=document.querySelector('#package-status');let player=null,api=null,reporter=null,latest=null,timer=null,periodic=null,stopped=false,review=false,savedFinished=false;
const show=(message,kind='error')=>{notice.textContent=message;notice.dataset.kind=kind;};
const expectedStamp=contentStamp(course.chapters.map(ch=>({id:ch.id,blocks:ch.blocks.map(b=>({id:b.id,content:b.content,required:b.required}))}))),storageKey='course-studio:web:'+settings.identifier+':'+course.id;
const legacy=settings.format==='scorm12',scormLimit=legacy?4096:64000;
function valid(value){return value?.snapshot?.courseId===course.id&&value.snapshot.stamp===expectedStamp;}
function localRead(){try{return decodeSuspend(course,localStorage.getItem(storageKey),{limit:2000000});}catch{return null;}}
function resumeChoice(){return new Promise(resolve=>{const dialog=el('dialog',{class:'package-dialog','aria-label':'Продолжить обучение?'});dialog.append(el('h2',{},'Продолжить обучение?'),el('p',{},'У вас есть сохранённое прохождение. Продолжить с прошлого места или начать сначала?'),el('div',{class:'package-dialog-actions'},el('button',{type:'button',onclick:()=>{dialog.close();resolve(false);}},'Начать сначала'),el('button',{type:'button',class:'primary',onclick:()=>{dialog.close();resolve(true);}},'Продолжить')));dialog.addEventListener('cancel',e=>e.preventDefault());dialog.addEventListener('close',()=>removeDialog(dialog));document.body.append(dialog);dialog.showModal();});}
function save(){
 clearTimeout(timer);
 if(stopped||review||!player)return;
 latest=player.snapshot()||latest;
 if(!latest)return;
 try{
  let ok=legacy&&api?reporter.update(latest):true,encoded;
  try{
   encoded=encodeSuspend(course,{snapshot:latest,meta:reporter?.metadata()||{},savedAt:Date.now()},
    {limit:api?scormLimit:2000000});
  }catch(e){
   if(legacy&&api)api.commit();
   throw e;
  }
  if(!api){
   try{localStorage.setItem(storageKey,encoded);}
   catch{show('Браузер запретил сохранение. Прогресс останется только до закрытия этой вкладки.');}
   return;
  }
  if(!legacy)ok=reporter.update(latest);
  const position={chapterId:course.chapters[latest.current]?.id,...latest.position};
  const location=legacy?String(latest.current+1)+':'+(latest.position?.blockId||''):JSON.stringify(position).slice(0,1000);
  ok=api.write('cmi.location',location)&&ok;
  ok=api.write('cmi.suspend_data',encoded)&&ok;
  ok=api.write('cmi.exit','suspend')&&ok;
  ok=api.flushComments()&&ok;
  ok=api.commit()&&ok;
  if(ok){
   if(!notice.textContent||notice.dataset.kind==='error')show(latest.finished?'Результат передан в LMS.':'Прогресс сохранён в LMS.','saved');
   savedFinished=latest.finished;
   if(!latest.finished)setTimeout(()=>{if(notice.dataset.kind==='saved')notice.textContent='';},1800);
  }
  return ok;
 }catch(e){show(e.message);return false;}
}
function changed(index,snapshot){latest=snapshot;if(api&&!review&&reporter)reporter.update(snapshot);clearTimeout(timer);timer=setTimeout(save,snapshot.finished&&!savedFinished?0:900);}
async function start(scorm=true){
 applyTheme(host,course.theme);host.replaceChildren(loadingIndicator('Открываем курс'));let saved=null,priorState=false;
 if(scorm){api=createScormAPI(findScormAPI(window,settings.format),{format:settings.format,onError:message=>show(message)});if(!api.initialize()){host.replaceChildren(el('div',{class:'package-loading'},el('h2',{},'Не удалось подключиться к LMS'),el('p',{},'Загрузите ZIP в LMS с поддержкой '+(legacy?'SCORM 1.2':'SCORM 2004 4th Edition')+' и запускайте курс оттуда. Из отдельной папки результаты не отправляются.'),el('button',{type:'button',onclick:()=>location.reload()},'Повторить'),el('button',{type:'button',onclick:()=>{api=null;notice.textContent='';start(false);}},'Просмотреть без LMS')));return;}
  // Some hosts restore suspend_data before Terminate has changed entry to resume.
  // Honor a matching LMS-provided snapshot and the author's resume policy; never
  // substitute browser storage across LMS assignments. New attempts must clear LMS data.
  review=['review','browse'].includes(api.read('cmi.mode'));const raw=api.read('cmi.suspend_data');priorState=!!raw;saved=decodeSuspend(course,raw,{limit:scormLimit});if(raw&&!valid(saved))show('Сохранённое состояние относится к другой версии курса или повреждено. Курс начнётся сначала.');
 }else {saved=localRead();if(settings.format!=='html')show('Просмотр без LMS. Прогресс сохраняется только в этом браузере.','warning');}
 if(!valid(saved))saved=null;let use=!!saved;if(settings.resume==='restart'&&!review)use=false;else if(settings.resume==='ask'&&saved&&!review)use=await resumeChoice();
 if(api){reporter=createScormReporter(course,api,{settings,meta:use?saved.meta:{},onWarning:message=>show(message,'warning')});if(review)show('Режим просмотра LMS. Результат и сохранённое прохождение не изменяются.','warning');else if(!use&&(saved||priorState))for(const [k,v]of Object.entries({min:0,max:100,raw:0,scaled:0}))api.write('cmi.score.'+k,v);}
 const variableContext=api?{learnerName:api.read('cmi.learner_name'),learnerId:api.read('cmi.learner_id')}:undefined;
 player=createCoursePlayer(course,{variableContext,debugTransport:api?{inspect:()=>({...api.diagnostics(),writable:api.active&&!review,review,outcome:reporter.outcome}),subscribe:fn=>api.subscribe(fn),sendStatus:kind=>{if(review||!api.active||!reporter.overrideStatus(kind))return false;return save();}}:undefined,snapshot:use?saved.snapshot:undefined,onChange:changed});host.replaceChildren(player.element);if(!review)save();periodic=setInterval(save,15000);
}
function terminate(){if(stopped)return;save();stopped=true;clearTimeout(timer);clearInterval(periodic);api?.terminate({review});}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save();});window.addEventListener('beforeunload',save);window.addEventListener('pagehide',event=>{if(event.persisted)save();else terminate();});window.addEventListener('unload',terminate);
start(settings.format!=='html').catch(e=>show('Не удалось открыть курс: '+e.message));
