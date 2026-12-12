import {el,removeDialog} from './dom.js?v=nested-lists-55';
import {assessmentDefaults,changeAssessmentDefault} from './assessment-defaults.js';
export function courseTestSettings(course,{selectField,button,onChange=()=>{},editable=true}){
 const values=assessmentDefaults(course),card=el('section',{class:'settings-card course-test-defaults'},el('h2',{},'Тесты'),el('p',{},'Значения по умолчанию для новых тестов и вопросов. В каждом тесте их можно изменить отдельно.'));
 for(const [key,label]of [['shuffleQuestions','Перемешивать вопросы в тестах по умолчанию'],['shuffleAnswers','Перемешивать ответы в вопросах по умолчанию']]){
  if(!editable){card.append(el('p',{},label+': '+(values[key]?'Да':'Нет')));continue;}
  const field=selectField(label,values[key]?'yes':'no',[['no','Нет'],['yes','Да']],value=>{const next=value==='yes';field.querySelector('select').value=assessmentDefaults(course)[key]?'yes':'no';if(next===assessmentDefaults(course)[key])return;
   const d=el('dialog',{class:'dialog','aria-label':'Применение настройки тестов'}),apply=scope=>{changeAssessmentDefault(course,key,next,scope);d.close();onChange();};
   d.append(el('div',{class:'dialog-header'},el('h2',{},'Где применить настройку?')),el('div',{class:'dialog-content'},el('p',{},`${label}: ${next?'Да':'Нет'}.`),el('p',{},key==='shuffleAnswers'?'Изменение касается только ответов ОиМ и МиМ. Упражнения сохраняют свою механику перемешивания.':'Банк вопросов по-прежнему выдаёт случайную выборку, а закреплённые вопросы сохраняют свои позиции.'),el('p',{},'«Только к новым» сохраняет все текущие настройки. «Применить ко всем» заменит этот параметр во всех существующих тестах курса и задаст его для новых.')),el('div',{class:'dialog-footer defaults-confirm-actions'},button('Отмена',()=>d.close(),'ghost'),button('Только к новым',()=>apply('new'),'secondary'),button('Применить ко всем',()=>apply('all'),'primary')));
   d.addEventListener('close',()=>removeDialog(d));document.body.append(d);d.showModal();});card.append(field);
 }
 return card;
}
