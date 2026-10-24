import {el} from './dom.js?v=nested-lists-55';
const expandedRules=new WeakMap();
export function entryTestSettings(block,{course,selectField,button,refresh}){
 const c=block.content,box=el('section',{class:'entry-test-settings'});box.append(selectField('Тип теста',c.testKind||'intermediate',[['intermediate','Промежуточный тест'],['entry','Входной тест']],value=>{c.testKind=value;c.chapterRules||=[];refresh();}));if(c.testKind!=='entry')return box;
 box.append(el('h4',{},'Учитывать материал курса'),el('p',{class:'inline-help'},'Выберите главу и вопросы, которые проверяют её материал. Глава засчитывается, если все выбранные вопросы отвечены верно в одной завершённой попытке. Общий балл теста считается отдельно. Итоговый тест можно зачесть таким же способом.'));
 if(!course){box.append(el('p',{class:'notice'},'Откройте тест в курсе, чтобы выбрать главы.'));return box;}
 c.chapterRules||=[];if(!expandedRules.has(c))expandedRules.set(c,new Set(c.chapterRules.slice(0,1).map(r=>r.chapterId)));const expanded=expandedRules.get(c);
 for(const [index,rule]of c.chapterRules.entries()){
  const chapter=course.chapters.find(ch=>ch.id===rule.chapterId),card=el('details',{class:'entry-rule','data-ui-key':'entry-rule:'+rule.chapterId,...(expanded.has(rule.chapterId)?{open:''}:{})},el('summary',{class:'entry-rule-heading'},el('strong',{},(chapter?.kind==='final-test'?'⊙ ':'')+(chapter?.title||'Глава удалена')),el('small',{},`Вопросов: ${rule.questionIds.length}`)));
  card.addEventListener('toggle',()=>{if(card.isConnected){if(card.open)expanded.add(rule.chapterId);else expanded.delete(rule.chapterId);}});
  card.append(el('p',{class:'inline-help'},'Правильно ответить на все отмеченные вопросы:'));
  c.questions.forEach((q,i)=>{const input=el('input',{type:'checkbox','aria-label':`Зачёт «${chapter?.title}»: вопрос ${i+1}`});input.checked=rule.questionIds.includes(q.id);input.addEventListener('change',()=>{rule.questionIds=input.checked?[...rule.questionIds,q.id]:rule.questionIds.filter(id=>id!==q.id);refresh();});card.append(el('label',{class:'entry-question-choice'},input,el('span',{},`${i+1}. ${q.prompt||'Вопрос без текста'}`)));});
  if(!rule.questionIds.length)card.append(el('p',{class:'notice'},'Выберите хотя бы один вопрос. Пока глава не будет засчитываться.'));if(chapter?.blocks.some(b=>b.id===block.id))card.append(el('p',{class:'inline-help'},'Эта глава содержит входной тест. При зачёте всё её содержимое откроется для свободного просмотра.'));card.append(button('Убрать привязку',()=>{c.chapterRules.splice(index,1);expanded.delete(rule.chapterId);refresh();},'ghost'));box.append(card);
 }
 const available=course.chapters.filter(ch=>!c.chapterRules.some(r=>r.chapterId===ch.id));if(available.length)box.append(selectField('Добавить главу для зачёта','',[['','Выберите главу'],...available.map(ch=>[ch.id,(ch.kind==='final-test'?'⊙ Итоговый тест · ':'')+ch.title])],id=>{if(id){c.chapterRules.push({chapterId:id,questionIds:[]});expanded.add(id);refresh();}}));else box.append(el('p',{class:'inline-help'},'Все главы курса добавлены. Уточните вопросы для каждой главы.'));
 return box;
}
