import {correctResponse,gradeQuestion,validAnswer} from './assessment-model.js';
import {blanks,wordPool,normalizeShort} from './exercise-model.js';
const controllers=new WeakMap();
export const registerDebugAssessment=(element,controller)=>controllers.set(element,controller);
export const debugAssessment=element=>controllers.get(element);
export function debugAnswer(question,correct=true){
 const q=question;let answer=q.type==='short-answer'?q.options.find(o=>normalizeShort(o.body))?.body:q.type==='gaps'?Object.fromEntries(blanks(q).map(s=>[s.id,s.id])):correctResponse(q);
 if(correct)return validAnswer(q,answer)&&gradeQuestion(q,answer)?structuredClone(answer):null;
 if(q.type==='single')answer=[q.options.find(o=>!o.correct)?.id];
 else if(q.type==='multiple'){const wrong=q.options.find(o=>!o.correct);answer=wrong?[wrong.id]:q.options.filter(o=>o.correct).slice(1).map(o=>o.id);}
 else if(q.type==='short-answer'){answer='Неверный ответ';while(q.options.some(o=>normalizeShort(o.body)===normalizeShort(answer)))answer+='!';}
 else if(q.type==='ranking'){[answer[0],answer[1]]=[answer[1],answer[0]];}
 else if(q.type==='matching'){const [a,b]=q.pairs;[answer[a.left.id],answer[b.left.id]]=[answer[b.left.id],answer[a.left.id]];}
 else if(q.type==='sorting'){const first=q.groups.find(g=>g.cards.length),other=q.groups.find(g=>g.id!==first.id);answer[first.cards[0].id]=other.id;}
 else if(q.type==='gaps'){
  const pool=wordPool(q);for(const segment of blanks(q))for(const item of pool){if(item.body===segment.text)continue;const candidate={...answer},occupied=Object.keys(candidate).find(id=>candidate[id]===item.id);if(occupied)candidate[occupied]=candidate[segment.id];candidate[segment.id]=item.id;if(validAnswer(q,candidate)&&!gradeQuestion(q,candidate))return candidate;}return null;
 }
 return validAnswer(q,answer)&&!gradeQuestion(q,answer)?structuredClone(answer):null;
}
const label=(x,i=0)=>x.body?.trim()||'Вариант '+(i+1)+(x.image?' · изображение':'');
export function describeDebugAnswer(q,answer){
 if(answer===null)return ['Полный неверный ответ для этого набора вариантов невозможен.'];
 if(q.type==='short-answer')return [answer];
 if(q.type==='ranking')return answer.map((id,i)=>(i+1)+'. '+label(q.options.find(o=>o.id===id),i));
 if(q.type==='matching')return Object.entries(answer).map(([left,right])=>{const cards=q.pairs.flatMap(p=>[p.left,p.right]);return label(cards.find(c=>c.id===left))+' ↔ '+label(cards.find(c=>c.id===right));});
 if(q.type==='sorting')return q.groups.map(g=>g.title+': '+Object.keys(answer).filter(id=>answer[id]===g.id).map(id=>label(q.groups.flatMap(g=>g.cards).find(c=>c.id===id))).join(', '));
 if(q.type==='gaps')return blanks(q).map((s,i)=>'Пропуск '+(i+1)+': '+wordPool(q).find(o=>o.id===answer[s.id])?.body);
 return answer.map(id=>label(q.options.find(o=>o.id===id)));
}
export function debugKeyRows(q){
 if(['single','multiple'].includes(q.type))return q.options.map((o,i)=>({text:label(o,i),correct:o.correct,images:o.image?[o.image]:[]}));
 if(q.type==='short-answer')return q.options.map(o=>({text:o.body,correct:true}));
 return describeDebugAnswer(q,debugAnswer(q)).map(text=>({text,correct:true}));
}
