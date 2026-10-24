import {gradeQuestion} from './assessment-model.js';
import {normalizeShort,blanks,wordPool} from './exercise-model.js';
const short=(value,n=250)=>String(value).slice(0,n).replace(/[\uD800-\uDBFF]$/,'');
export const scormDuration=milliseconds=>'PT'+(Math.max(0,Math.round(milliseconds/10))/100).toFixed(2)+'S';
// Explicit hundredths keep UTC unambiguous and work with legacy validators that
// accept the timezone designator only when a fractional part is present.
export function scormTimestamp(value=Date.now()){
 const date=new Date(value);if(!Number.isFinite(date.getTime()))throw TypeError('Некорректная дата для SCORM');
 return date.toISOString().replace(/\.\d{3}Z$/,'.00Z');
}
// Some legacy localized-string validators reject newlines. Keep human-readable
// descriptions/comments on one line without altering actual learner responses.
export const scormText=value=>String(value).replace(/[\r\n\u2028\u2029]+/g,' · ');
// Short identifiers stay ASCII and delimiter-free. Human-readable full answers also go to the comment.
const token=(prefix,index)=>prefix+(index+1);
export function describeResponse(q,answer){if(q.type==='short-answer')return String(answer);if(['single','multiple','ranking'].includes(q.type))return answer.map(id=>q.options.find(o=>o.id===id)?.body||id).join(q.type==='ranking'?' → ':'; ');if(q.type==='matching')return q.pairs.map(p=>p.left.body+' → '+(q.pairs.find(x=>x.right.id===answer[p.left.id])?.right.body||'—')).join('; ');if(q.type==='sorting')return q.groups.flatMap(g=>g.cards).map(c=>c.body+' → '+(q.groups.find(g=>g.id===answer[c.id])?.title||'—')).join('; ');if(q.type==='gaps'){const pool=wordPool(q);return blanks(q).map(s=>s.text+' → '+(pool.find(w=>w.id===answer[s.id])?.body||'—')).join('; ');}return JSON.stringify(answer);}
export function scormInteraction(block,q,answer,{run,attempt,timestamp=Date.now(),latency=0}={}){
 let type,learner,patterns=[],legend='';const option=id=>token('a',q.options.findIndex(o=>o.id===id));
 if(['single','multiple'].includes(q.type)){type='choice';learner=answer.map(option).join('[,]');patterns=[q.options.filter(o=>o.correct).map(o=>option(o.id)).join('[,]')];legend=q.options.map((o,i)=>token('a',i)+'='+o.body).join('; ');}
 if(q.type==='short-answer'){type='fill-in';learner=String(answer);patterns=[...new Set(q.options.map(o=>normalizeShort(o.body)))].map(s=>'{case_matters=false}{order_matters=false}'+s);}
 if(q.type==='ranking'){type='sequencing';learner=answer.map(option).join('[,]');patterns=[q.options.map(o=>option(o.id)).join('[,]')];legend=q.options.map((o,i)=>token('a',i)+'='+o.body).join('; ');}
 if(q.type==='matching'){type='matching';const right=id=>token('r',q.pairs.findIndex(p=>p.right.id===id));learner=q.pairs.map((p,i)=>token('l',i)+'[.]'+right(answer[p.left.id])).join('[,]');patterns=[q.pairs.map((p,i)=>token('l',i)+'[.]'+right(p.right.id)).join('[,]')];legend=q.pairs.map((p,i)=>token('l',i)+'='+p.left.body+'; '+token('r',i)+'='+p.right.body).join('; ');}
 if(q.type==='sorting'){type='matching';const cards=q.groups.flatMap(g=>g.cards),group=id=>token('g',q.groups.findIndex(g=>g.id===id));learner=cards.map((c,i)=>token('c',i)+'[.]'+group(answer[c.id])).join('[,]');patterns=[cards.map((c,i)=>token('c',i)+'[.]'+group(q.groups.find(g=>g.cards.includes(c)).id)).join('[,]')];legend=cards.map((c,i)=>token('c',i)+'='+c.body).join('; ')+'; '+q.groups.map((g,i)=>token('g',i)+'='+g.title).join('; ');}
 if(q.type==='gaps'){type='matching';const missing=blanks(q),pool=wordPool(q),word=text=>token('w',pool.findIndex(w=>w.body===text));learner=missing.map((s,i)=>token('b',i)+'[.]'+word(pool.find(w=>w.id===answer[s.id])?.body)).join('[,]');patterns=[missing.map((s,i)=>token('b',i)+'[.]'+word(s.text)).join('[,]')];legend=missing.map((s,i)=>token('b',i)+'=пропуск '+(i+1)).join('; ')+'; '+pool.map((w,i)=>token('w',i)+'='+w.body).join('; ');}
 const correct=gradeQuestion(q,answer),id='urn:course-studio:'+run+':'+block.id+':'+attempt+':'+q.id,detail='Тест: '+block.content.title+'\nВопрос: '+q.prompt+'\nОтвет: '+describeResponse(q,answer)+(legend?'\nОбозначения: '+legend:'');
 return {id,type,description:short(q.prompt),learnerResponse:short(learner,4000),patterns:patterns.map(p=>short(p,4000)),result:correct?'correct':'incorrect',timestamp:scormTimestamp(timestamp),latency:scormDuration(latency),objectiveId:'urn:course-studio:test:'+block.id,comment:short(detail,4000),truncated:learner.length>4000||patterns.some(p=>p.length>4000)||detail.length>4000};
}
