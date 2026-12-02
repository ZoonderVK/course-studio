import {sourceQuestion} from './final-assessment.js';
import {isExercise} from './exercise-model.js';
import {renderExerciseAuthor} from './exercise-author.js?v=nested-lists-55';
import {el} from './dom.js?v=nested-lists-55';
import {authorImageFile,courseImage} from './media-viewer.js?v=nested-lists-55';
import {newQuestion,questionTypes,requiredCorrect,questionCount} from './assessment-model.js';
import {moveAssessmentUnit,setQuestionType,copyQuestion,copyAnswer,deleteQuestion,deleteAnswer} from './assessment-authoring.js';
export function renderCheckCanvas(c,{onCheckEdit=()=>{},onCheckImage=()=>{},onImageFile,course,assessmentKind},textElement){
 const root=el('div',{class:'check-test check-canvas'}),instance=crypto.randomUUID();
 const text=(tag,holder,key,path,label,editable=true)=>{const node=textElement(tag,holder[key],holder.rich?.[key],path,editable);if(editable){node.setAttribute('aria-label',label);node.setAttribute('data-placeholder',label);}return node;};
 const button=(label,title,fn,disabled=false)=>{const b=el('button',{type:'button',class:'check-tool',title,'aria-label':title,onclick:e=>{e.stopPropagation?.();fn();}},label);b.disabled=disabled;return b;};
 const menu=(name,entries)=>{const details=el('details',{class:'check-unit-menu'}),summary=el('summary',{'aria-label':name,title:name},'⋯'),panel=el('div',{class:'check-menu-items'});
  for(const [label,fn,disabled=false]of entries)panel.append(button(label,label,()=>{details.open=false;fn();},disabled));
  details.addEventListener('toggle',()=>{if(details.open)root.querySelectorAll('.check-unit-menu').forEach(other=>{if(other!==details)other.open=false;});});details.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();details.open=false;summary.focus();}});details.addEventListener('focusout',e=>{if(e.relatedTarget&&!details.contains(e.relatedTarget))details.open=false;});details.append(summary,panel);return details;};
 root.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.check-unit-menu'))root.querySelectorAll('.check-unit-menu').forEach(menu=>menu.open=false);});
 const move=(items,index,delta)=>()=>{if(moveAssessmentUnit(items,index,delta))onCheckEdit();};
 const arrows=(items,index,label)=>el('div',{class:'check-order-tools'},button('↑','Поднять '+label,move(items,index,-1),index===0),button('↓','Опустить '+label,move(items,index,1),index===items.length-1));
 const imageOptions=(holder,key)=>({editing:true,onFile:authorImageFile({editing:true,onImageFile},holder,key)});
 const photo=(holder,label)=>el('div',{class:'check-canvas-image'},courseImage({src:holder.image,alt:label,caption:''},imageOptions(holder,'image')),
  holder.image?button('×','Убрать '+label,()=>{holder.image='';onCheckEdit();}):null);
 root.append(el('div',{class:'check-eyebrow'},el('span',{},assessmentKind==='final'?'ИТОГОВЫЙ ТЕСТ':c.testKind==='entry'?'ВХОДНОЙ ТЕСТ':'ПРОВЕРОЧНЫЙ ТЕСТ'),el('span',{},`${c.questions.length} вопросов · порог ${c.passPercent}%`)),text('h2',c,'title','title','Название теста'),text('div',c,'intro','intro','Вступление к тесту'),el('p',{class:'check-hint'},`Нужно ответить верно минимум на ${requiredCorrect(c)} из ${questionCount(c)} вопросов. Отметьте верные ответы и редактируйте текст прямо здесь.`));
 if(c.showCover&&(c.cover||onImageFile))root.append(courseImage({src:c.cover,alt:'Обложка теста',caption:''},imageOptions(c,'cover')));
 const questions=el('div',{class:'check-canvas-questions check-author-questions'});root.append(questions);
 c.questions.forEach((q,i)=>{const prefix=`questions.${i}`,card=el('article',{class:'check-canvas-question','data-question-id':q.id}),type=el('select',{class:'check-type-select','aria-label':`Тип вопроса ${i+1}`},...[...questionTypes].map(([id,t])=>el('option',{value:id},t.label)));type.value=q.type;
  type.addEventListener('change',()=>{setQuestionType(q,type.value,course);onCheckEdit();});
  const commands=menu(`Меню вопроса ${i+1}`, [['Копировать вопрос',()=>{if(copyQuestion(c,i))onCheckEdit();},c.questions.length>=100],['Вставить картинку в вопрос',()=>onCheckImage(q)],['Удалить вопрос',()=>{if(deleteQuestion(c,i))onCheckEdit();},c.questions.length<=1]]);
  if(q.source){const origin=course&&sourceQuestion(course,q);card.append(el('div',{class:'question-origin'},'↔ '+(origin?origin.chapter.title+' → '+origin.block.content.title:'Связанный вопрос')+' · общий вопрос'));}if(c.bankEnabled&&c.pins.includes(q.id))card.append(el('div',{class:'question-pin-label'},'Закреплён · позиция '+(c.pins.indexOf(q.id)+1)));
  card.append(el('div',{class:'check-question-tools'},el('strong',{},`Вопрос ${i+1}`),type,arrows(c.questions,i,`вопрос ${i+1}`),commands),text('h3',q,'prompt',prefix+'.prompt',`Текст вопроса ${i+1}`));if(q.image||onImageFile)card.append(photo(q,'картинку вопроса'));
  if(isExercise(q))card.append(renderExerciseAuthor(q,prefix,{text,button,menu,photo,arrows,onCheckEdit,onCheckImage,onImageFile}));else{
  const answers=el('div',{class:'check-canvas-answers'});card.append(answers);
  q.options.forEach((o,j)=>{const correct=el('input',{type:q.type==='single'?'radio':'checkbox',name:'answer-key-'+instance+'-'+q.id,'aria-label':`Верный ответ ${j+1} вопроса ${i+1}`});correct.checked=o.correct;
   correct.addEventListener('change',()=>{if(q.type==='single')q.options.forEach(x=>x.correct=x.id===o.id);else{if(!correct.checked&&q.options.filter(x=>x.correct).length===1){correct.checked=true;return;}o.correct=correct.checked;}onCheckEdit();});
   const answer=el('div',{class:'check-canvas-answer'+(o.correct?' is-key':''),'data-answer-id':o.id},el('label',{class:'check-answer-key',title:'Отметить правильный ответ'},correct,el('span',{},String(j+1))),text('div',o,'body',prefix+`.options.${j}.body`,`Текст ответа ${j+1} вопроса ${i+1}`),el('div',{class:'check-answer-tools'},arrows(q.options,j,`ответ ${j+1} вопроса ${i+1}`),menu(`Меню ответа ${j+1} вопроса ${i+1}`, [['Копировать ответ',()=>{if(copyAnswer(q,j))onCheckEdit();},q.options.length>=20],['Вставить фото в ответ',()=>onCheckImage(o)],['Удалить ответ',()=>{if(deleteAnswer(q,j))onCheckEdit();},q.options.length<=2]])));
   if(o.image||onImageFile)answer.append(photo(o,'фото ответа'));answers.append(answer);
  });
  card.append(button('+ Добавить ответ','Добавить ответ в вопрос '+(i+1),()=>{q.options.push({id:crypto.randomUUID(),body:'Новый вариант',image:'',correct:false});onCheckEdit();},q.options.length>=20));
  }
  if(c.feedbackMode!=='off'&&q.feedback!=='off'){
   const editable=c.feedbackMode==='individual',source=editable&&q.feedback==='custom'?q:c,feedback=el('div',{class:'check-canvas-feedback'+(editable?'':' is-readonly')});
   for(const [key,label,kind]of [['correctFeedback','Верно','success'],['incorrectFeedback','Неверно','failure']])feedback.append(el('div',{class:'check-feedback is-'+kind},el('strong',{},label),text('div',source,key,prefix+'.'+key,`${label}: фидбек вопроса ${i+1}`,editable)));
   if(!editable)feedback.append(el('small',{},'Общий фидбек — редактируется в настройках справа.'));card.append(feedback);
  }
  questions.append(card);
 });
 const add=el('div',{class:'check-add-questions'});for(const [type,t]of questionTypes)add.append(button('+ '+t.label,'Добавить вопрос '+t.label,()=>{c.questions.push(newQuestion(type,course));onCheckEdit();},c.questions.length>=100));root.append(add);return root;
}
