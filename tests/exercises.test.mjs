import test from 'node:test';
import assert from 'node:assert/strict';
import {newQuestion,newCheckTest,validCheckTest,gradeQuestion,validAnswer,beginAttempt,submitAnswer,nextQuestion,updateAttemptDraft,restoreCheckState,assessmentInteractions} from '../public/assessment-model.js';
import {exerciseTypes,blanks,wordPool,sortingCards,normalizeShort,gapSegments} from '../public/exercise-model.js';
import {newCourse,newBlock,validateCourse,copyCourseDocument,courseMediaEntries,remapCourseMedia,contentTarget,safeMedia} from '../public/core.js?v=nested-lists-55';
import {copyQuestion,setQuestionType} from '../public/assessment-authoring.js';
const fresh=()=>({used:0,unlocked:false,attempt:null});
const solution=q=>q.type==='short-answer'?q.options[0].body:q.type==='ranking'?q.options.map(o=>o.id):q.type==='matching'?Object.fromEntries(q.pairs.map(p=>[p.left.id,p.right.id])):q.type==='sorting'?Object.fromEntries(q.groups.flatMap(g=>g.cards.map(c=>[c.id,g.id]))):Object.fromEntries(blanks(q).map(s=>[s.id,s.id]));
test('every exercise has a valid shared model, a typed complete response and exact grading',()=>{
 for(const type of exerciseTypes.keys()){const c=newCheckTest(),q=newQuestion(type);c.questions=[q];assert.equal(validCheckTest(c,safeMedia),true,type);const answer=solution(q);assert.equal(validAnswer(q,answer),true,type);assert.equal(gradeQuestion(q,answer),true,type);assert.equal(validAnswer(q,null),false,type);assert.equal(gradeQuestion(q,null),false,type);}
});
test('short answers normalize case, Unicode and whitespace but reject other words',()=>{
 const q=newQuestion('short-answer');q.options[0].body='  Новый   ответ ';q.options.push({...q.options[0],id:crypto.randomUUID(),body:'Синоним'});for(const text of ['новый ответ','  НОВЫЙ  ОТВЕТ  ','СИНОНИМ'])assert.equal(gradeQuestion(q,text),true);for(const text of ['ответ','Новый ответ!','','   '])assert.equal(gradeQuestion(q,text),false);assert.equal(normalizeShort('Ａ'),'a');
});
test('ranking must contain every identity once in exactly the authored order',()=>{
 const q=newQuestion('ranking'),correct=solution(q);assert.equal(gradeQuestion(q,[...correct].reverse()),false);assert.equal(validAnswer(q,correct.slice(1)),false);assert.equal(validAnswer(q,[correct[0],correct[0],correct[2]]),false);
 const c=newCheckTest();c.questions=[q];for(const random of [()=>0,()=>.99999]){const s=beginAttempt(c,fresh(),random);assert.notDeepEqual(s.attempt.options[q.id],correct);assert.deepEqual([...s.attempt.options[q.id]].sort(),[...correct].sort());}
});
test('matching requires a full bijection and sorting uses group membership independently of insertion order',()=>{
 const q=newQuestion('matching'),a=solution(q),[p1,p2]=q.pairs;assert.equal(gradeQuestion(q,{[p1.left.id]:p2.right.id,[p2.left.id]:p1.right.id}),false);assert.equal(validAnswer(q,{[p1.left.id]:p2.right.id,[p2.left.id]:p2.right.id}),false);assert.equal(validAnswer(q,{[p1.left.id]:p1.right.id},false),true);assert.equal(validAnswer(q,{[p1.left.id]:p1.right.id}),false);
 const s=newQuestion('sorting'),correct=solution(s);assert.equal(gradeQuestion(s,Object.fromEntries(Object.entries(correct).reverse())),true);correct[s.groups[0].cards[0].id]=s.groups[1].id;assert.equal(gradeQuestion(s,correct),false);assert.equal(validAnswer(s,{bad:s.groups[0].id},false),false);
});
test('gap choices cannot reuse a word identity, reject distractors and allow identical words to swap identities',()=>{
 const q=newQuestion('gaps');q.segments=gapSegments('Слово и слово');q.segments.filter(s=>s.text==='слово'||s.text==='Слово').forEach(s=>s.blank=true);q.distractors=[{id:crypto.randomUUID(),body:'лишнее'}];let a=solution(q);assert.equal(gradeQuestion(q,a),true);const ids=blanks(q).map(s=>s.id);a[ids[0]]=q.distractors[0].id;assert.equal(gradeQuestion(q,a),false);a[ids[1]]=q.distractors[0].id;assert.equal(validAnswer(q,a),false);
 q.segments=gapSegments('слово и слово');q.segments.filter(s=>s.text==='слово').forEach(s=>s.blank=true);const [first,second]=blanks(q);assert.equal(gradeQuestion(q,{[first.id]:second.id,[second.id]:first.id}),true);
});
test('attempts retain shuffled layouts, partial answers and scored typed interactions through JSON reload',()=>{
 const c=newCheckTest();c.questions=[...exerciseTypes.keys()].map(newQuestion);let state=beginAttempt(c,fresh(),()=>0);
 for(const q of c.questions){const answer=solution(q),draft=q.type==='short-answer'?'не закончил':q.type==='ranking'?state.attempt.options[q.id]:Object.fromEntries(Object.entries(answer).slice(0,1));state=updateAttemptDraft(c,state,draft);const restored=restoreCheckState(c,JSON.parse(JSON.stringify(state)));assert.deepEqual(restored,state,q.type);state=submitAnswer(c,restored,answer);state=nextQuestion(c,state);}
 assert.equal(state.unlocked,true);assert.equal(state.used,1);assert.equal(assessmentInteractions(c,state).length,5);assert.ok(assessmentInteractions(c,state).every(i=>i.result==='correct'));assert.deepEqual(restoreCheckState(c,JSON.parse(JSON.stringify(state))),state);
 const bad=structuredClone(state);bad.attempt.layouts[c.questions[2].id].left=['bad'];assert.equal(restoreCheckState(c,bad).used,0);
});
test('course copies, standalone question copies and inline paths keep embedded identities and media intact',()=>{
 const course=newCourse(),block=newBlock('check-test');course.chapters[0].blocks=[block];block.content.questions=[...exerciseTypes.keys()].map(newQuestion);const match=block.content.questions.find(q=>q.type==='matching'),sort=block.content.questions.find(q=>q.type==='sorting'),asset=crypto.randomUUID();course.assets=[{id:asset,name:'image.png',mime:'image/png'}];match.pairs[0].left.image='asset:'+asset;sort.groups[0].cards[0].image='asset:'+asset;assert.deepEqual(validateCourse(course),[]);assert.equal(courseMediaEntries(course).filter(e=>e.holder[e.key]==='asset:'+asset).length,2);
 const {course:copy}=copyCourseDocument(course);assert.deepEqual(validateCourse(copy),[]);assert.notEqual(copy.chapters[0].blocks[0].content.questions[2].pairs[0].left.id,match.pairs[0].left.id);const original=block.content.questions[2],clone=copyQuestion(block.content,2);assert.notEqual(clone.pairs[0].right.id,original.pairs[0].right.id);assert.equal(gradeQuestion(clone,solution(clone)),true);
 const replacement=crypto.randomUUID();remapCourseMedia(course,new Map([[asset,replacement]]));course.assets[0].id=replacement;assert.deepEqual(validateCourse(course),[]);
 assert.equal(contentTarget(block.content,'questions.2.pairs.0.left.body').holder,original.pairs[0].left);assert.equal(contentTarget(block.content,'questions.4.groups.0.cards.0.body').holder,sort.groups[0].cards[0]);assert.equal(contentTarget(block.content,'questions.2.pairs.0.left.id'),null);
});
test('type changes discard previous answer structures while preserving prompt and feedback',()=>{
 const q=newQuestion('matching'),id=q.id;q.prompt='Свой вопрос';q.correctFeedback='Свой фидбек';setQuestionType(q,'gaps');assert.equal(q.id,id);assert.equal(q.prompt,'Свой вопрос');assert.equal(q.correctFeedback,'Свой фидбек');assert.equal(q.pairs,undefined);assert.ok(q.segments.length);setQuestionType(q,'single');assert.equal(q.segments,undefined);assert.equal(q.options.filter(o=>o.correct).length,1);
});
test('invalid nested exercise data is rejected without crashing the course validator',()=>{
 for(const [type,bad]of [['matching',{pairs:[null,null]}],['sorting',{groups:[null,null]}],['gaps',{segments:[null]}],['short-answer',{options:null}],['ranking',{options:[]}]] ){const course=newCourse(),b=newBlock('check-test');b.content.questions=[Object.assign(newQuestion(type),bad)];course.chapters[0].blocks=[b];assert.doesNotThrow(()=>validateCourse(course),type);assert.ok(validateCourse(course).length,type);}
});
test('matching does not expose solved rows initially, and gap dropdowns use independent option orders',()=>{
 const c=newCheckTest(),m=newQuestion('matching'),g=newQuestion('gaps');g.segments=gapSegments('раз два');g.segments.filter(s=>/^(раз|два)$/.test(s.text)).forEach(s=>s.blank=true);c.questions=[m,g];
 for(const random of [()=>0,()=>.999999]){const state=beginAttempt(c,fresh(),random),layout=state.attempt.layouts[m.id];assert.equal(layout.left.every((id,i)=>m.pairs.some(p=>p.left.id===id&&p.right.id===layout.right[i])),false);const orders=Object.values(state.attempt.layouts[g.id].words);assert.notDeepEqual(orders[0],orders[1]);}
});
