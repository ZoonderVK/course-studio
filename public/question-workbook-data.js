import {newQuestion,newCheckTest,validCheckTest,questionReady} from './assessment-model.js';
import {gapSegments} from './exercise-model.js';
export const typeNames={'single':'Один из многих','multiple':'Многие из многих','short-answer':'Краткий ответ','ranking':'Ранжирование','matching':'Сопоставление','sorting':'Сортировка','gaps':'Пропущенные слова'};
export const questionHeaders=['Код вопроса','Тип','Вопрос','Картинка','Перемешать ответы','Фидбек','Верно','Неверно','Текст с пропусками'];
export const answerHeaders=['Код вопроса','Роль','Группа','Текст','Правая часть','Верный','Картинка','Картинка справа','Код группы'];
export const workbookInstructions=[
 ['Шаблон вопросов Course Studio','Версия 1. Только вопросы и ответы. Настройки теста остаются в конструкторе.'],
 ['Как заполнить','На листе «Вопросы» одна строка на вопрос. Код произвольный, уникальный. Ответы связаны с вопросом по коду.'],
 ['Типы','Один из многих; Многие из многих; Краткий ответ; Ранжирование; Сопоставление; Сортировка; Пропущенные слова.'],
 ['Один / многие из многих','Роль «Вариант». В «Верный» укажите Да или Нет. Для одного из многих верный вариант ровно один.'],
 ['Краткий ответ','Роль «Вариант». Каждый допустимый ответ — отдельная строка; все они верные. Регистр и лишние пробелы не важны.'],
 ['Ранжирование','Роль «Вариант». Строки ответов идут в правильной последовательности сверху вниз.'],
 ['Сопоставление','Роль «Пара». «Текст» — слева, «Правая часть» — справа. Одна правильная связь на строку.'],
 ['Сортировка','Роль «Группа» создаёт группу с названием из колонки «Группа». Роль «Карточка» добавляет в неё «Текст». Одинаковые названия различайте колонкой «Код группы».'],
 ['Пропущенные слова','В колонке «Текст с пропусками» обрамите пропуски: Вода — это [[жидкость]]. Лишние слова: роль «Лишнее слово».'],
 ['Картинки','HTTPS-ссылки или asset:UUID из этого курса. Сами файлы в XLSX не включены. Для переноса файлов используйте JSON курса.'],
 ['Фидбек','inherit — общий текст; custom — индивидуальный текст из Верно / Неверно; off — отключён. Настройка всего теста имеет приоритет.'],
 ['Порядок и импорт','Порядок вопросов и ответов задаётся порядком строк. Импорт заменяет вопросы итогового теста; связи с источниками и закрепления сбрасываются.'],
 ['Оформление','Служебный лист хранит оформление экспортированных текстов. Если текст изменён, оформление этого текста сбрасывается. Служебный лист не редактируйте.'],
 ['Ограничения','1–100 вопросов. Формулы не поддерживаются. MP4, файлы и правила попыток не входят в эту таблицу. Примеры можно заменить своими вопросами.']
];
const text=x=>String(x??'').trim();
const yes=x=>['да','true','1','yes'].includes(text(x).toLowerCase());
const media=s=>s===''||/^asset:[a-f0-9-]{36}$/.test(s)||(()=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}})();
export function questionsToSheets(questions){const qrows=[questionHeaders],arows=[answerHeaders],meta=[['Код вопроса','Часть','Данные']];
 questions.forEach((q,i)=>{const key=String(i+1),add=(role,group='',body='',right='',correct='',image='',rightImage='',groupCode='')=>arows.push([key,role,group,body,right,correct,image,rightImage,groupCode]);qrows.push([key,typeNames[q.type],q.prompt,q.image,q.shuffleAnswers?'Да':'Нет',q.feedback,q.correctFeedback,q.incorrectFeedback,q.type==='gaps'?q.segments.map(s=>s.blank?'[['+s.text+']]':s.text).join(''):'']);
  if(['single','multiple','short-answer','ranking'].includes(q.type))q.options.forEach(o=>add('Вариант','',o.body,'',o.correct?'Да':'Нет',o.image));
  if(q.type==='matching')q.pairs.forEach(p=>add('Пара','',p.left.body,p.right.body,'',p.left.image,p.right.image));
  if(q.type==='sorting')q.groups.forEach((g,index)=>{const code=String(index+1);add('Группа',g.title,'','','','','',code);g.cards.forEach(c=>add('Карточка',g.title,c.body,'','',c.image,'',code));});
  if(q.type==='gaps')q.distractors.forEach(d=>add('Лишнее слово','',d.body));
  const json=JSON.stringify(q);for(let pos=0;pos<json.length;pos+=30000)meta.push([key,String(pos/30000+1),json.slice(pos,pos+30000)]);
 });return {'Вопросы':qrows,'Ответы':arows,'Инструкция':workbookInstructions,'Служебные':meta};
}
function objects(rows,headers,sheet){if(!Array.isArray(rows)||!headers.every((h,i)=>rows[0]?.[i]===h))throw Error(`Лист «${sheet}»: заголовки не совпадают с шаблоном. Скачайте актуальный шаблон.`);return rows.slice(1).map((row,i)=>({row:i+2,values:row.map(v=>text(v))})).filter(e=>e.values.some(Boolean));}
function preserveRich(old,value){if(!old||!value||typeof value!=='object')return;if(old.rich){const rich={};for(const [key,doc]of Object.entries(old.rich))if(old[key]===value[key])rich[key]=structuredClone(doc);if(Object.keys(rich).length)value.rich=rich;}for(const key of Object.keys(value)){if(key==='rich')continue;if(Array.isArray(value[key])&&Array.isArray(old[key]))value[key].forEach((v,i)=>preserveRich(old[key][i],v));}}
export function sheetsToQuestions(sheets){const qs=objects(sheets['Вопросы'],questionHeaders,'Вопросы'),answers=objects(sheets['Ответы'],answerHeaders,'Ответы'),errors=[],keys=new Set(),result=[];
 if(qs.length<1||qs.length>100)throw Error('На листе «Вопросы» должно быть от 1 до 100 вопросов.');
 const metadata=new Map();for(const r of (sheets['Служебные']||[]).slice(1)){const key=text(r[0]);metadata.set(key,(metadata.get(key)||'')+(r[2]||''));}
 for(const entry of qs){const [key,typeName,prompt,image='',shuffle='',feedback='inherit',correctFeedback='Верно!',incorrectFeedback='Неверно!',gapText='']=entry.values,where=`Вопросы, строка ${entry.row}`;if(!key||keys.has(key)){errors.push(`${where}: код вопроса пустой или повторяется.`);continue;}keys.add(key);const type=Object.entries(typeNames).find(([code,name])=>name===typeName||code===typeName)?.[0];if(!type){errors.push(`${where}: неизвестный тип «${typeName}».`);continue;}
  const q=newQuestion(type);Object.assign(q,{prompt,image,shuffleAnswers:yes(shuffle),feedback:feedback||'inherit',correctFeedback:correctFeedback||'Верно!',incorrectFeedback:incorrectFeedback||'Неверно!'});const rows=answers.filter(a=>a.values[0]===key),card=(body,image='')=>({id:crypto.randomUUID(),body,image});
  try{if(['single','multiple','short-answer','ranking'].includes(type)){q.options=rows.map(({row,values:r})=>{if(r[1]!=='Вариант')throw Error(`Ответы, строка ${row}: ожидается роль «Вариант».`);if(r[5]&&!['да','нет','true','false','1','0','yes','no'].includes(r[5].toLowerCase()))throw Error(`Ответы, строка ${row}: в «Верный» укажите Да или Нет.`);return {...card(r[3]||'',r[6]||''),correct:type==='short-answer'||yes(r[5])};});}
   if(type==='matching'){q.pairs=rows.map(({row,values:r})=>{if(r[1]!=='Пара')throw Error(`Ответы, строка ${row}: ожидается роль «Пара».`);return {id:crypto.randomUUID(),left:card(r[3]||'',r[6]||''),right:card(r[4]||'',r[7]||'')};});}
   if(type==='sorting'){q.groups=[];const groupKeys=new Map();for(const {row,values:r}of rows){if(!['Группа','Карточка'].includes(r[1])||!r[2])throw Error(`Ответы, строка ${row}: укажите роль Группа / Карточка и название группы.`);const key=r[8]||r[2];let g=groupKeys.get(key);if(r[1]==='Группа'&&g)throw Error(`Ответы, строка ${row}: группа повторяется.`);if(!g){g={id:crypto.randomUUID(),title:r[2],cards:[]};q.groups.push(g);groupKeys.set(key,g);}if(g.title!==r[2])throw Error(`Ответы, строка ${row}: для одного кода группы указаны разные названия.`);if(r[1]==='Карточка')g.cards.push(card(r[3]||'',r[6]||''));}}
   if(type==='gaps'){q.segments=[];let pos=0;for(const match of gapText.matchAll(/\[\[([^\[\]]+)\]\]/gu)){q.segments.push(...gapSegments(gapText.slice(pos,match.index)),{id:crypto.randomUUID(),text:match[1],blank:true});pos=match.index+match[0].length;}q.segments.push(...gapSegments(gapText.slice(pos)));q.distractors=rows.map(({row,values:r})=>{if(r[1]!=='Лишнее слово')throw Error(`Ответы, строка ${row}: ожидается роль «Лишнее слово».`);return {id:crypto.randomUUID(),body:r[3]||''};});}
   if(metadata.has(key)){let original;try{original=JSON.parse(metadata.get(key));}catch{}preserveRich(original,q);}
   if(!validCheckTest({...newCheckTest(),questions:[q]},media)||!questionReady(q))throw Error(`${where}: проверьте варианты, правильные ответы, картинки, пары, группы и пропуски.`);result.push(q);
  }catch(e){errors.push(e.message);}
 }
 for(const {row,values}of answers)if(!keys.has(values[0]))errors.push(`Ответы, строка ${row}: вопрос «${values[0]}» отсутствует.`);
 if(errors.length)throw Error(errors.slice(0,15).join('\n'));return result;
}
