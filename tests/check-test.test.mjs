import test from 'node:test';
import assert from 'node:assert/strict';
import {newCheckTest,newQuestion,validCheckTest,requiredCorrect,gradeQuestion,beginAttempt,submitAnswer,nextQuestion,resultFor,canRetry,canContinue,questionFeedback,restoreCheckState} from '../public/assessment-model.js';
import {newCourse,newBlock,validateCourse,safeMedia,courseMediaEntries,remapCourseMedia,copyCourseDocument} from '../public/core.js?v=nested-lists-55';
import {createStudySession} from '../public/study.js?v=nested-lists-55';
import {createCourseProgress} from '../public/learning-state.js?v=nested-lists-55';
const fresh=()=>({used:0,unlocked:false,attempt:null});
function finish(c,s,correct=true){s=beginAttempt(c,s,()=>0);for(const id of s.attempt.order){const q=c.questions.find(q=>q.id===id);s=submitAnswer(c,s,correct?q.options.filter(o=>o.correct).map(o=>o.id):[q.options.find(o=>!o.correct).id]);s=nextQuestion(c,s);}return s;}

test('shared course contract validates tests and every question/answer/cover asset survives copying and remapping',()=>{
 const course=newCourse(),b=newBlock('check-test');course.chapters[0].blocks=[b];assert.deepEqual(validateCourse(course),[]);
 const asset=crypto.randomUUID(),replacement=crypto.randomUUID();course.assets=[{id:asset,name:'test.png',mime:'image/png'}];b.content.cover='asset:'+asset;b.content.questions[0].image='asset:'+asset;b.content.questions[0].options[0].image='asset:'+asset;
 assert.equal(courseMediaEntries(course).filter(e=>e.holder[e.key]==='asset:'+asset).length,3);
 const {course:copied}=copyCourseDocument(course);assert.notEqual(copied.chapters[0].blocks[0].id,b.id);assert.deepEqual(validateCourse(copied),[]);
 remapCourseMedia(course,new Map([[asset,replacement]]));course.assets[0].id=replacement;assert.deepEqual(validateCourse(course),[]);assert.equal(courseMediaEntries(course).filter(e=>e.holder[e.key]==='asset:'+replacement).length,3);
 for(const bad of [null,{...b.content,questions:{}},{...b.content,questions:[null]},{...b.content,questions:[{...b.content.questions[0],options:{}}]}]){b.content=bad;assert.doesNotThrow(()=>validateCourse(course));assert.ok(validateCourse(course).length);}
});
test('single and multiple choice score exact sets; percentage threshold rounds required count upward',()=>{
 const q=newQuestion('multiple');q.options.push({id:crypto.randomUUID(),body:'Тоже верно',image:'',correct:true});
 const correct=q.options.filter(o=>o.correct).map(o=>o.id);assert.equal(gradeQuestion(q,correct),true);assert.equal(gradeQuestion(q,[...correct].reverse()),true);assert.equal(gradeQuestion(q,[correct[0]]),false);assert.equal(gradeQuestion(q,q.options.map(o=>o.id)),false);assert.equal(gradeQuestion(q,[...correct,correct[0]]),false);assert.equal(gradeQuestion(q,['invalid']),false);
 q.type='single';assert.equal(gradeQuestion(q,correct),false);
 const c=newCheckTest();c.questions=Array.from({length:6},()=>newQuestion());assert.equal(requiredCorrect(c),5);let s=beginAttempt(c,fresh());for(const [i,id] of s.attempt.order.entries()){const q=c.questions.find(q=>q.id===id);s=nextQuestion(c,submitAnswer(c,s,[q.options[i===5?1:0].id]));}assert.deepEqual(resultFor(c,s.attempt),{correct:5,total:6,percent:83,passed:true});
});
test('finite attempt routing respects final failure, separate success rule and no duplicate consumption',()=>{
 const c=newCheckTest();c.attemptLimit=2;let s=beginAttempt(c,fresh());assert.equal(s.used,1);assert.equal(beginAttempt(c,s),s);assert.equal(canContinue(c,s),false);
 s=finish(c,s,false);assert.equal(s.used,1);assert.equal(canContinue(c,s),false);assert.equal(canRetry(c,s),true);
 s=finish(c,s,false);assert.equal(s.used,2);assert.equal(canContinue(c,s),true);assert.equal(canRetry(c,s),false);assert.equal(beginAttempt(c,s),s);
 c.allowFailure=false;s=finish(c,finish(c,fresh(),false),false);assert.equal(canContinue(c,s),false);
 c.allowSuccess=false;s=finish(c,fresh(),true);assert.equal(resultFor(c,s.attempt).passed,true);assert.equal(canContinue(c,s),false);
 c.allowSuccess=true;s=finish(c,fresh(),true);assert.equal(canContinue(c,s),true);s=beginAttempt(c,s);assert.equal(canContinue(c,s),true,'opening stays unlocked while retrying');
});
test('unlimited attempts distinguish first completed attempt from pass-only and never unlock partial work',()=>{
 const c=newCheckTest();c.attemptLimit=null;let s=finish(c,fresh(),false);assert.equal(canContinue(c,s),true);assert.equal(canRetry(c,s),true);
 c.unlimitedRule='pass';s=finish(c,fresh(),false);assert.equal(canContinue(c,s),false);s=finish(c,s,true);assert.equal(canContinue(c,s),true);
 c.questions.push(newQuestion());s=beginAttempt(c,fresh());s=submitAnswer(c,s,[c.questions[0].options[0].id]);assert.equal(canContinue(c,s),false);
});
test('question and answer permutations stay fixed through reload; malformed stored attempts reset safely',()=>{
 const c=newCheckTest();c.shuffleQuestions=true;c.questions.push(newQuestion('multiple'));c.questions.forEach(q=>q.shuffleAnswers=true);
 let s=beginAttempt(c,fresh(),()=>0);assert.deepEqual(s.attempt.order,[...c.questions.map(q=>q.id)].reverse());assert.deepEqual(s.attempt.options[c.questions[0].id],[...c.questions[0].options.map(o=>o.id)].reverse());
 const q=c.questions.find(q=>q.id===s.attempt.order[0]);s=submitAnswer(c,s,[q.options[0].id]);assert.equal(submitAnswer(c,s,[q.options[1].id]),s);assert.deepEqual(restoreCheckState(c,JSON.parse(JSON.stringify(s))),s);
 for(const bad of [{...s,used:2},{...s,attempt:{...s.attempt,order:['bad']}},{...s,attempt:{...s.attempt,index:99}},{...s,attempt:{...s.attempt,answers:{unknown:['bad']}}}])assert.deepEqual(restoreCheckState(c,bad),fresh());
});
test('global and per-question feedback have predictable overrides',()=>{
 const c=newCheckTest(),q=c.questions[0];assert.equal(questionFeedback(c,q,true),'Верно!');q.feedback='custom';q.correctFeedback='Свой ответ';assert.equal(questionFeedback(c,q,true),'Свой ответ');c.feedbackMode='common';assert.equal(questionFeedback(c,q,true),'Верно!');q.feedback='off';assert.equal(questionFeedback(c,q,true),null);q.feedback='custom';c.feedbackMode='off';assert.equal(questionFeedback(c,q,false),null);
});
test('question model rejects invalid answer keys, limits and unsafe media',()=>{
 const c=newCheckTest();assert.equal(validCheckTest(c,safeMedia),true);
 for(const edit of [x=>x.questions[0].options.forEach(o=>o.correct=false),x=>x.questions[0].options.forEach(o=>o.correct=true),x=>x.questions[0].options[1].id=x.questions[0].options[0].id,x=>x.cover='javascript:alert(1)',x=>x.passPercent=101,x=>x.attemptLimit=0,x=>x.questions[0].type='unknown']){const d=structuredClone(c);edit(d);assert.equal(validCheckTest(d,safeMedia),false);}
});
test('learner snapshots retain attempts and chapter completion remains blocked until routing allows it',()=>{
 const course=newCourse(),block=newBlock('check-test');course.chapters[0].blocks=[block];let study=createStudySession();const progress=createCourseProgress(course);assert.equal(progress.complete(0,study),false);assert.equal(study.isRequired(block),true);
 study.setQuiz(block,beginAttempt(block.content,study.quiz(block)));const snapshot=JSON.parse(JSON.stringify(progress.snapshot(study)));study=createStudySession();study.restore(snapshot.study);assert.equal(study.quiz(block).used,1);assert.equal(progress.complete(0,study),false);
 study.setQuiz(block,finish(block.content,study.quiz(block),false));assert.equal(progress.complete(0,study),true);assert.equal(study.status(block).complete,true);
 const restored=createStudySession();restored.restore(JSON.parse(JSON.stringify(study.snapshot())));assert.equal(restored.status(block).complete,true);block.content.questions[0].prompt+=' Изменён';assert.equal(restored.status(block).complete,false);assert.equal(restored.quiz(block).used,0);
});
