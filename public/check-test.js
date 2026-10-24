import {registerDebugAssessment,debugAnswer} from './debug-assessment.js';
import {isExercise} from './exercise-model.js';
import {renderExercise} from './exercise-player.js?v=nested-lists-55';
import {renderCheckCanvas} from './check-canvas.js?v=nested-lists-55';
import {el} from './dom.js?v=nested-lists-55';
import {courseImage} from './media-viewer.js?v=nested-lists-55';
import {questionTypes,questionReady,validAnswer,updateAttemptDraft,requiredCorrect,questionCount,gradeQuestion,beginAttempt,submitAnswer,nextQuestion,resultFor,canRetry,canContinue,questionFeedback} from './assessment-model.js';
const action=(label,fn,primary=true)=>el('button',{type:'button',class:'check-button'+(primary?' is-primary':''),onclick:fn},label);
const picture=(src,alt,editing=false)=>courseImage({src,alt,caption:''},{editing});
export function renderCheckTest(c,options={},textElement=(tag,plain)=>el(tag,{},plain)){
 const {editing=false,quizState,onQuizChange=()=>{}}=options;if(editing)return renderCheckCanvas(c,options,textElement);
 let disposeExercise=()=>{};const instance=crypto.randomUUID(),root=el('div',{class:'check-test'});let state=quizState||{used:0,unlocked:false,attempt:null};
 registerDebugAssessment(root,{context(){const a=state.attempt,q=a&&c.questions.find(q=>q.id===a.order[a.index]);return {title:c.title,kind:options.assessmentKind||c.testKind||'intermediate',question:q||null,index:a?.index,total:a?.order.length||questionCount(c),answered:!!q&&Object.hasOwn(a.answers,q.id),result:resultFor(c,a),started:!!a};},select(correct){const a=state.attempt,q=a&&c.questions.find(q=>q.id===a.order[a.index]);if(!q||Object.hasOwn(a.answers,q.id))return false;const answer=debugAnswer(q,correct);if(answer===null)return false;update(updateAttemptDraft(c,state,answer),false);return true;}});
 const hint=()=>el('p',{class:'check-hint'},`Положительный результат — ${c.passPercent}% правильных ответов и выше. Нужно ответить верно минимум на ${requiredCorrect(c)} из ${questionCount(c)} вопросов.`);
 const attempts=()=>c.attemptLimit===null?'Количество попыток не ограничено':`Попытки: ${state.used} из ${c.attemptLimit}`;
 function update(next,focus='question'){state=next;onQuizChange(next);paint(focus);}
 function paint(focus=false){
  disposeExercise();root.replaceChildren();root.append(el('div',{class:'check-eyebrow'},el('span',{},options.assessmentKind==='final'?'ИТОГОВЫЙ ТЕСТ':c.testKind==='entry'?'ВХОДНОЙ ТЕСТ':'ПРОВЕРКА ЗНАНИЙ'),el('span',{},attempts())),textElement('h2',c.title||'Проверим знания',c.rich?.title,'title'));
  if(options.chapterCredited)root.append(el('p',{class:'entry-chapter-note'},options.assessmentKind==='final'?'Итоговый тест зачтён по результатам входного тестирования. При желании можно пройти его для себя.':'Эта глава уже зачтена входным тестированием. Тест можно пройти для себя.'));
  const a=state.attempt,r=resultFor(c,a);
  if(!a&&c.questions.some(q=>!questionReady(q))){root.append(el('p',{class:'check-hint'},'Автор ещё не закончил подготовку упражнения. Проверьте заполнение карточек и пропусков.'));return;}
  if(!a){if(c.showCover&&c.cover)root.append(picture(c.cover,'Обложка теста'));root.append(textElement('div',c.intro,c.rich?.intro,'intro'),hint(),el('p',{class:'check-rules'},options.chapterCredited?'Этот тест можно пройти для себя. Материал главы уже засчитан.':c.attemptLimit===null?(c.unlimitedRule==='first'?'Продолжение откроется после первой завершённой попытки.':'Продолжение откроется после успешного прохождения.'):`${c.allowSuccess?'Успешное прохождение откроет продолжение.':'При успешном результате продолжение закрыто.'} ${c.allowFailure?'Если попытки закончатся, продолжение откроется даже при неуспехе.':'Если попытки закончатся без успеха, продолжение останется закрытым.'}`),action('Приступить',()=>update(beginAttempt(c,state))));return;}
  if(r&&a.index>=a.order.length){
   root.append(el('div',{class:'check-result '+(r.passed?'is-success':'is-failure'),role:'status'},el('span',{class:'check-result-icon','aria-hidden':'true'},r.passed?'✓':'!'),el('h3',{},r.passed?'Сдал':'Есть замечания'),el('div',{class:'check-score'},`${r.percent}%`),el('p',{},`Верно: ${r.correct} из ${r.total}. Проходной порог: ${c.passPercent}%.`),textElement('div',r.passed?c.successText:c.failureText,c.rich?.[r.passed?'successText':'failureText'],r.passed?'successText':'failureText')),el('p',{class:'check-hint'},(canContinue(c,state)||options.isChapterCredited?.())?'Продолжение открыто. Можно изучать материал дальше.':canRetry(c,state)?'Продолжение закрыто. Попробуйте пройти тест ещё раз.':'Попытки закончились. Продолжение закрыто правилами теста.'));
   if(c.testKind==='entry'&&options.renderEntryResult)root.append(options.renderEntryResult());
   if(canRetry(c,state)){const retry=action('Попробовать ещё раз',()=>{if(!options.isCourseFinished?.())update(beginAttempt(c,state));},!canContinue(c,state));retry.setAttribute('data-assessment-retry','');retry.disabled=!!options.isCourseFinished?.();root.append(retry);}if(focus)queueMicrotask(()=>{const title=root.querySelector('.check-result h3');if(title){title.tabIndex=-1;title.focus();}});return;
  }
  const q=c.questions.find(q=>q.id===a.order[a.index]);if(!q)return;
  const answered=Object.hasOwn(a.answers,q.id),chosen=new Set(isExercise(q)?[]:a.answers[q.id]||a.drafts?.[q.id]||[]),multiple=questionTypes.get(q.type).multiple;
  const heading=textElement('h3',q.prompt||`Вопрос ${a.index+1}`,q.rich?.prompt,`questions.${c.questions.indexOf(q)}.prompt`),fieldset=el('fieldset',{class:'check-options'},el('legend',{class:'check-choice-hint'},multiple?'Выберите все правильные варианты':'Выберите один правильный ответ'));
  heading.classList.add('check-question-title');heading.tabIndex=-1;
  root.append(el('div',{class:'check-step'},el('span',{},`Вопрос ${a.index+1} из ${a.order.length}`),el('div',{class:'check-progress',role:'progressbar','aria-label':'Прогресс теста','aria-valuemin':'0','aria-valuemax':String(a.order.length),'aria-valuenow':String(Object.keys(a.answers).length)},el('i',{style:{width:Object.keys(a.answers).length/a.order.length*100+'%'}}))),heading);if(q.image)root.append(picture(q.image,'Изображение к вопросу'));
  let submit;
  if(isExercise(q)){const widget=renderExercise(q,{answer:a.answers[q.id]??a.drafts?.[q.id],order:a.options[q.id],layout:a.layouts[q.id],answered,reveal:answered&&questionFeedback(c,q,gradeQuestion(q,a.answers[q.id]))!==null,onChange:value=>{state=updateAttemptDraft(c,state,value);onQuizChange(state);submit.disabled=!validAnswer(q,value);}},textElement);disposeExercise=()=>widget.destroy();root.append(widget.element);submit=action('Ответить',()=>update(submitAnswer(c,state,widget.getAnswer()),'feedback'));submit.disabled=!validAnswer(q,widget.getAnswer());}else{
  submit=action('Ответить',()=>update(submitAnswer(c,state,[...chosen]),'feedback'));submit.disabled=!chosen.size;
  for(const id of a.options[q.id]){const o=q.options.find(o=>o.id===id),input=el('input',{type:multiple?'checkbox':'radio',name:'question-'+instance+'-'+q.id,value:id,'aria-label':o.body||'Вариант ответа'});input.checked=chosen.has(id);input.disabled=answered;
   const reveal=answered&&questionFeedback(c,q,gradeQuestion(q,a.answers[q.id]))!==null,correctness=reveal?(o.correct?' is-correct':chosen.has(id)?' is-incorrect':''):'';
   const label=el('label',{class:'check-option'+(chosen.has(id)?' is-selected':'')+correctness},input,el('span',{class:'check-option-content'},textElement('div',o.body||'Вариант ответа',o.rich?.body,`questions.${c.questions.indexOf(q)}.options.${q.options.indexOf(o)}.body`),o.image?picture(o.image,o.body||'Изображение варианта',true):null));
   if(reveal&&(o.correct||chosen.has(id)))label.append(el('span',{class:'check-answer-verdict',role:'img','aria-label':o.correct?'Правильный ответ':'Неверный ответ',title:o.correct?'Правильный ответ':'Неверный ответ'},o.correct?'✓':'✕'));
   input.addEventListener('change',()=>{if(!multiple)chosen.clear();if(input.checked)chosen.add(id);else chosen.delete(id);fieldset.querySelectorAll('label').forEach(l=>l.classList.toggle('is-selected',l.querySelector('input').checked));submit.disabled=!chosen.size;state=updateAttemptDraft(c,state,[...chosen]);onQuizChange(state);});fieldset.append(label);
  }
  root.append(fieldset);
  }
  if(answered){const correct=gradeQuestion(q,a.answers[q.id]),feedback=questionFeedback(c,q,correct);if(feedback!==null)root.append(el('div',{class:'check-feedback '+(correct?'is-success':'is-failure'),role:'status'},el('strong',{},correct?'✓':'!'),textElement('div',feedback|| (correct?'Верно!':'Неверно!'),(c.feedbackMode==='individual'&&q.feedback==='custom'?q:c).rich?.[correct?'correctFeedback':'incorrectFeedback'],`questions.${c.questions.indexOf(q)}.${correct?'correctFeedback':'incorrectFeedback'}`)));root.append(action(a.index===a.order.length-1?'Посмотреть результат':'Следующий вопрос',()=>update(nextQuestion(c,state))));}else root.append(submit);
  if(focus)queueMicrotask(()=>{if(focus==='feedback'){const target=root.querySelector('.check-feedback')||root.querySelector('.check-button');if(target){if(target.tagName!=='BUTTON')target.tabIndex=-1;target.focus();}}else heading.focus();});
 }
 paint();return root;
}
