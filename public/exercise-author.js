import {copyAnswer} from './assessment-authoring.js';
import {el} from './dom.js?v=nested-lists-55';
import {card,pair,group,gapSegments,isWord} from './exercise-model.js';
export function renderExerciseAuthor(q,prefix,{text,button,menu,photo,arrows,onCheckEdit,onCheckImage,onImageFile}){
 const root=el('div',{class:'exercise-author'}),refresh=onCheckEdit,edit=(holder,key,path,label)=>text('div',holder,key,path,label),remove=(items,index,min=0)=>{if(items.length>min){items.splice(index,1);refresh();}};
 const cardEditor=(c,path,label,onDelete,disabled=false)=>{const box=el('div',{class:'exercise-author-card'},edit(c,'body',path+'.body',label),menu('Меню: '+label,[['Вставить фото',()=>onCheckImage(c)],['Удалить карточку',onDelete,disabled]]));if(c.image||onImageFile)box.append(photo(c,'картинку карточки'));return box;};
 if(q.type==='short-answer'||q.type==='ranking'){
  root.append(el('p',{class:'check-hint'},q.type==='short-answer'?'Добавьте все допустимые варианты ответа. Регистр и пробелы по краям не учитываются; лишние пробелы внутри сворачиваются.':'Расположите варианты в правильном порядке сверху вниз. Для ученика они всегда перемешиваются.'));
  q.options.forEach((o,i)=>{const row=el('div',{class:'exercise-author-card'},el('span',{class:'exercise-number'},String(i+1)),edit(o,'body',`${prefix}.options.${i}.body`,q.type==='short-answer'?`Допустимый ответ ${i+1}`:`Шаг ${i+1}`));if(q.type==='ranking')row.append(arrows(q.options,i,`шаг ${i+1}`));row.append(menu('Меню варианта '+(i+1),[['Копировать вариант',()=>{if(copyAnswer(q,i))refresh();},q.options.length>=(q.type==='ranking'?30:50)],...(q.type==='ranking'?[['Вставить фото',()=>onCheckImage(o)]]:[]),['Удалить вариант',()=>remove(q.options,i,q.type==='short-answer'?1:2),q.options.length<=(q.type==='short-answer'?1:2)]]));if(o.image||(onImageFile&&q.type==='ranking'))row.append(photo(o,'картинку варианта'));root.append(row);});root.append(button('+ Добавить '+(q.type==='short-answer'?'ответ':'шаг'),'Добавить вариант упражнения',()=>{q.options.push({...card(),correct:true});refresh();},q.options.length>=(q.type==='ranking'?30:50)));
 }
 if(q.type==='matching'){
  root.append(el('p',{class:'check-hint'},'Создайте правильные пары в одной строке. Слева и справа для ученика карточки перемешиваются независимо.'));
  q.pairs.forEach((p,i)=>{const row=el('div',{class:'exercise-pair-editor'},cardEditor(p.left,`${prefix}.pairs.${i}.left`,`Левая карточка пары ${i+1}`,()=>remove(q.pairs,i,2),q.pairs.length<=2),el('span',{class:'exercise-pair-link','aria-label':'Правильная пара'},'↔'),cardEditor(p.right,`${prefix}.pairs.${i}.right`,`Правая карточка пары ${i+1}`,()=>remove(q.pairs,i,2),q.pairs.length<=2));root.append(row);});root.append(button('+ Добавить пару','Добавить пару',()=>{q.pairs.push(pair());refresh();},q.pairs.length>=30));
 }
 if(q.type==='sorting'){
  root.append(el('p',{class:'check-hint'},'Создайте группы и поместите в каждую правильные карточки. Ученику карточки будут предложены по одной в случайном порядке.'));
  const grid=el('div',{class:'exercise-groups'});q.groups.forEach((g,i)=>{const box=el('section',{class:'exercise-group exercise-group-author'},edit(g,'title',`${prefix}.groups.${i}.title`,`Название группы ${i+1}`),button('×','Удалить группу '+(i+1),()=>{if(q.groups.length>2&&q.groups.some(other=>other!==g&&other.cards.length)){q.groups.splice(i,1);refresh();}},q.groups.length<=2||!q.groups.some(other=>other!==g&&other.cards.length)));
   g.cards.forEach((c,j)=>box.append(cardEditor(c,`${prefix}.groups.${i}.cards.${j}`,`Карточка ${j+1} группы ${i+1}`,()=>{if(q.groups.reduce((n,g)=>n+g.cards.length,0)>1)remove(g.cards,j);},q.groups.reduce((n,g)=>n+g.cards.length,0)<=1)));
   box.append(button('+ Карточка','Добавить карточку в группу '+(i+1),()=>{g.cards.push(card());refresh();},g.cards.length>=50||q.groups.reduce((n,g)=>n+g.cards.length,0)>=100));grid.append(box);});root.append(grid,button('+ Добавить группу','Добавить группу',()=>{q.groups.push(group());refresh();},q.groups.length>=20||q.groups.reduce((n,g)=>n+g.cards.length,0)>=100));
 }
 if(q.type==='gaps'){
  const input=el('textarea',{class:'exercise-passage-input','aria-label':'Текст с пропущенными словами',rows:'4',maxlength:'10000'});input.value=q.segments.map(s=>s.text).join('');
  const words=el('div',{class:'exercise-word-picker'}),paintWords=()=>{words.replaceChildren();for(const segment of q.segments){if(!isWord(segment)){words.append(document.createTextNode(segment.text));continue;}const b=button(segment.text,'Пропустить слово: '+segment.text,()=>{if(!segment.blank&&q.segments.filter(s=>s.blank).length>=50)return;segment.blank=!segment.blank;refresh();});b.classList.toggle('is-blank',segment.blank);b.setAttribute('aria-pressed',String(segment.blank));words.append(b);}};paintWords();
  input.addEventListener('change',()=>{const value=input.value;if(value===q.segments.map(s=>s.text).join(''))return;const next=gapSegments(value);if(next.length<1||next.length>1000){input.value=q.segments.map(s=>s.text).join('');return;}q.segments=next;refresh();});
  root.append(el('p',{class:'check-hint'},'Напишите текст, затем нажмите на слова, которые нужно пропустить. Выбранные слова автоматически попадают в список. Изменение текста заново создаёт пропуски.'),input,words,el('strong',{},'Лишние слова для выбора'));
  q.distractors.forEach((d,i)=>root.append(el('div',{class:'exercise-author-card'},edit(d,'body',`${prefix}.distractors.${i}.body`,`Лишнее слово ${i+1}`),button('×','Удалить лишнее слово '+(i+1),()=>remove(q.distractors,i)))));
  root.append(button('+ Добавить лишнее слово','Добавить лишнее слово',()=>{q.distractors.push({id:crypto.randomUUID(),body:'Лишнее слово'});refresh();},q.distractors.length>=50));
 }
 return root;
}
