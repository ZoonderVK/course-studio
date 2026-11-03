import {entryTestSettings} from './entry-test-editor.js?v=nested-lists-55';
import {finalTestSettings} from './final-test-editor.js?v=nested-lists-55';
import {el} from './dom.js?v=nested-lists-55';
import {newQuestion,questionTypes,requiredCorrect,questionCount} from './assessment-model.js';
const expandedQuestions=new WeakMap(),expandedRules=new WeakMap();
export function checkTestEditor(block,{field,selectField,mediaFields,button,refresh,onChange,course,downloadFile}){
 const c=block.content;if(!expandedQuestions.has(c))expandedQuestions.set(c,new Set([c.questions[0].id]));const expanded=expandedQuestions.get(c),box=el('div',{class:'check-editor'}),change=(holder,key,v)=>{holder[key]=v;if(holder.rich)delete holder.rich[key];onChange();},rebuild=(holder,key,v)=>{holder[key]=v;refresh();};
 const text=(holder,key,label,multiline=false)=>{const node=field(label,holder[key],v=>change(holder,key,v),{multiline,maxLength:holder===c&&key==='title'?500:10000});if(holder===c)node.querySelector('input,textarea')?.setAttribute('data-content-key',key);return node;};
 const yesNo=(label,holder,key)=>selectField(label,holder[key]?'yes':'no',[['yes','Да'],['no','Нет']],v=>rebuild(holder,key,v==='yes'));
 const image=(label,holder,key)=>el('details',{class:'check-image-editor'},el('summary',{},label+(holder[key]?' · добавлено':'')),mediaFields(label,holder,refresh,key),holder[key]?button('Убрать изображение',()=>rebuild(holder,key,''),'ghost'):null);
 const rules=el('details',{class:'check-rules-settings'},el('summary',{},'Правила, обложка и результаты'));rules.open=expandedRules.get(c)||false;rules.addEventListener('toggle',()=>{if(rules.isConnected)expandedRules.set(c,rules.open);});box.append(text(c,'title','Название теста'),rules);
 if(block.type==='check-test')rules.append(entryTestSettings(block,{course,selectField,button,refresh}));
 if(block.type==='final-test')rules.append(finalTestSettings(block,{course,field,selectField,mediaFields,button,refresh,downloadFile}));
 const thresholdText=()=>`Сейчас нужно ${requiredCorrect(c)} из ${questionCount(c)} правильных ответов. МиМ: все правильные варианты без лишних. Попытка расходуется при старте и сохраняется при обновлении страницы.`;
 const numeric=(label,key,min,max)=>field(label,c[key],v=>{const n=Number(v);if(Number.isInteger(n)&&n>=min&&n<=max){change(c,key,n);const hint=box.querySelector('.check-threshold-note');if(hint)hint.textContent=thresholdText();}},{type:'number',min,max,step:1});
 rules.append(el('h4',{},'Правила прохождения'),selectField('Количество попыток',c.attemptLimit===null?'unlimited':'limited',[['limited','Ограниченное'],['unlimited','Бесконечно']],v=>rebuild(c,'attemptLimit',v==='unlimited'?null:1)));
 if(c.attemptLimit===null)rules.append(selectField('Открывать продолжение',c.unlimitedRule,[['first','После первой завершённой попытки'],['pass','Только после успешного прохождения']],v=>rebuild(c,'unlimitedRule',v)));
 else rules.append(numeric('Попыток', 'attemptLimit',1,100),yesNo('Пускать дальше при успехе',c,'allowSuccess'),yesNo('Пускать дальше после неуспеха и исчерпания попыток',c,'allowFailure'));
 rules.append(numeric('Проходной балл, %','passPercent',1,100),el('p',{class:'inline-help check-threshold-note'},thresholdText()),yesNo('Перемешивать вопросы',c,'shuffleQuestions'),el('h4',{},'Вступление и обложка'),text(c,'intro','Вступительное слово',true),yesNo('Показывать обложку',c,'showCover'));
 if(c.showCover)rules.append(image('Обложка теста',c,'cover'));
 rules.append(el('h4',{},'Обратная связь'),selectField('Фидбек после ответа',c.feedbackMode,[['individual','Индивидуально для вопросов'],['common','Общий для всех вопросов'],['off','Отключить во всём тесте']],v=>rebuild(c,'feedbackMode',v)));
 if(c.feedbackMode==='common')rules.append(text(c,'correctFeedback','Общий фидбек: верно',true),text(c,'incorrectFeedback','Общий фидбек: неверно',true));
 rules.append(el('h4',{},'Окно результата'),text(c,'successText','Сдал: текст результата',true),text(c,'failureText','Есть замечания: текст результата',true));
 box.append(el('h4',{},`Вопросы · ${c.questions.length}`),el('p',{class:'inline-help'},'Вопросы, варианты, картинки и индивидуальные фидбэки редактируются прямо на холсте. Для порядка используйте стрелки, для копирования и удаления — меню ⋯.'));
 c.questions.forEach((q,i)=>{
  const card=el('details',{class:'check-question-editor',...(expanded.has(q.id)?{open:''}:{})},el('summary',{},`${i+1}. ${q.prompt||'Вопрос без текста'}`));
  card.addEventListener('toggle',()=>{if(card.isConnected){if(card.open)expanded.add(q.id);else expanded.delete(q.id);}});
  if(['single','multiple'].includes(q.type))card.append(yesNo('Перемешивать ответы',q,'shuffleAnswers'));else card.append(el('p',{class:'inline-help'},q.type==='short-answer'?'Принимается любой из добавленных допустимых ответов.':'Карточки и варианты этого упражнения перемешиваются автоматически.'));
  if(c.feedbackMode!=='off')card.append(selectField('Фидбек этого вопроса',q.feedback==='off'?'off':'on',[['on','Показывать'],['off','Не показывать']],v=>rebuild(q,'feedback',v==='off'?'off':q.feedback==='off'?'inherit':q.feedback)));
  box.append(card);
 });
 const addQuestions=el('details',{class:'check-add-questions'},el('summary',{},'Добавить вопрос'));
 for(const [type,t]of questionTypes){const b=button('+ '+t.label,()=>{const q=newQuestion(type,course);c.questions.push(q);expanded.add(q.id);refresh();},'ghost');b.disabled=c.questions.length>=100;addQuestions.append(b);}box.append(addQuestions);return box;
}
