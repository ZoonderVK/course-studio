import test from 'node:test';
import assert from 'node:assert/strict';
import {newCourse,newBlock,addCourseChapter,addFinalTest} from '../public/core.js';
import {newQuestion,validAnswer,gradeQuestion} from '../public/assessment-model.js';
import {debugAnswer,debugKeyRows} from '../public/debug-assessment.js';
import {createDebugSequence} from '../public/debug-keyboard.js';
import {createStudySession} from '../public/study.js?v=nested-lists-55';
import {createCourseProgress} from '../public/learning-state.js?v=nested-lists-55';
import {createScormAPI} from '../public/scorm-api.js';
import {createScormReporter} from '../public/scorm-reporting.js';
import {exportSettings} from '../public/export-model.js';
import {ScormMock} from './scorm-api-mock.mjs';
const types=['single','multiple','short-answer','ranking','matching','sorting','gaps'];
test('debug answer generation uses the same grading contract for all seven types',()=>{
 for(const type of types){const q=newQuestion(type);if(type==='gaps')q.distractors.push({id:crypto.randomUUID(),body:'другое'});for(const correct of [true,false]){const answer=debugAnswer(q,correct);assert.notEqual(answer,null,type);assert.equal(validAnswer(q,answer),true,type);assert.equal(gradeQuestion(q,answer),correct,type);}assert.ok(debugKeyRows(q).length);}
 const all=newQuestion('multiple');all.options.forEach(o=>o.correct=true);assert.equal(gradeQuestion(all,debugAnswer(all,false)),false);
});
test('word gaps without a distinct alternative never claim that an actually correct answer is wrong',()=>{const q=newQuestion('gaps');assert.equal(debugAnswer(q,false),null);const second={id:crypto.randomUUID(),text:'Другое',blank:true};q.segments.push(second);const wrong=debugAnswer(q,false);assert.ok(wrong);assert.equal(validAnswer(q,wrong),true);assert.equal(gradeQuestion(q,wrong),false);});
test('unlocking access persists only in matching learner progress and does not fabricate test outcomes',()=>{
 const course=newCourse(),gate=newBlock('code');gate.required=true;course.chapters[0].blocks=[gate];addCourseChapter(course);const final=addFinalTest(course).blocks[0],study=createStudySession(),p=createCourseProgress(course,null,study);course.navigation={showMenu:true,showChapterNumber:false,mode:'sequential'};
 assert.equal(p.canOpen(2),false);assert.equal(p.canFinish(0,study),false);p.unlockAll();assert.equal(p.canOpen(2),true);assert.equal(p.canFinish(0,study),true);assert.equal(study.status(gate).complete,false);assert.equal(study.assessmentResult(final).passed,false);assert.equal(p.isCompleted(1),false);
 const snapshot=p.snapshot(study),restored=createCourseProgress(course,snapshot,study);assert.equal(restored.accessUnlocked,true);assert.equal(restored.canOpen(2),true);assert.equal(createCourseProgress(course,null,createStudySession()).accessUnlocked,false);assert.equal(createCourseProgress(course,{...snapshot,stamp:'stale'},study).accessUnlocked,false);
 assert.equal(p.finish(2,study),true);assert.equal(p.allCompleted(),true);assert.equal(study.assessmentResult(final).passed,false);
});
const event=(key,extra={})=>({key,shiftKey:true,preventDefault(){this.prevented=true;},stopPropagation(){},...extra});
test('only exact shifted uppercase keyboard input toggles the panel; repeats, modifiers and timeout do not',()=>{
 let hits=0,time=100;const sequence=createDebugSequence({now:()=>time,onMatch:()=>hits++});for(const text of ['vfubz','МАГИЯ'])for(const key of text)sequence(event(key));assert.equal(hits,0);for(const key of 'VFUBZ')sequence(event(key,{shiftKey:false}));assert.equal(hits,0);for(const key of 'VFUBZ')sequence(event(key,{ctrlKey:true}));assert.equal(hits,0);
 for(const key of 'VFUBZ')sequence(event(key));assert.equal(hits,1);for(const key of 'VFUBZ')sequence(event(key));assert.equal(hits,2);
 sequence(event('V'));sequence(event('F',{repeat:true}));sequence(event('U'));sequence(event('B'));sequence(event('Z'));assert.equal(hits,2);sequence(event('V'));time+=5001;for(const key of 'FUBZ')sequence(event(key));assert.equal(hits,2);
});
test('typing the sequence inside an answer field restores its prior text, selection and draft notification',()=>{
 let hits=0,inputs=0;const target={tagName:'INPUT',value:'До после',selectionStart:3,selectionEnd:3,setSelectionRange(s,e){this.selectionStart=s;this.selectionEnd=e;},dispatchEvent(e){assert.equal(e.type,'input');inputs++;}},sequence=createDebugSequence({onMatch:()=>hits++});for(const key of 'VFUBZ'){const e=event(key,{target});sequence(e);if(!e.prevented){target.value=target.value.slice(0,target.selectionStart)+key+target.value.slice(target.selectionEnd);target.selectionStart++;target.selectionEnd=target.selectionStart;}}assert.equal(hits,1);assert.equal(target.value,'До после');assert.equal(target.selectionStart,3);assert.equal(inputs,1);
});
test('manual SCORM statuses survive subsequent automatic reporting and resume without inventing scores',()=>{
 const course=newCourse(),final=addFinalTest(course).blocks[0],study=createStudySession(),p=createCourseProgress(course,null,study),mock=new ScormMock(),api=createScormAPI(mock);assert.equal(api.initialize(),true);const settings=exportSettings(course),reporter=createScormReporter(course,api,{settings});reporter.update(p.snapshot(study));assert.equal(mock.values['cmi.success_status'],'unknown');assert.equal(reporter.overrideStatus('passed'),true);reporter.update(p.snapshot(study));assert.equal(api.commit(),true);assert.equal(mock.values['cmi.success_status'],'passed');assert.equal(mock.values['cmi.completion_status'],'incomplete');assert.equal(study.assessmentResult(final).passed,false);
 reporter.overrideStatus('completed');reporter.update(p.snapshot(study));assert.equal(api.commit(),true);reporter.update(p.snapshot(study));assert.equal(mock.values['cmi.completion_status'],'completed');assert.equal(mock.values['cmi.success_status'],'passed');assert.notEqual(mock.values['cmi.score.raw'],'100');
 const next=createScormReporter(course,api,{settings,meta:reporter.metadata()});next.update(p.snapshot(study));assert.equal(mock.values['cmi.success_status'],'passed');assert.equal(mock.values['cmi.completion_status'],'completed');const fresh=createScormReporter(course,api,{settings,meta:{}});fresh.update(p.snapshot(study));assert.equal(mock.values['cmi.success_status'],'unknown');assert.equal(mock.values['cmi.completion_status'],'incomplete');
});
test('SCORM diagnostics distinguish SetValue acceptance from Commit failure, redact suspend_data and bound the journal',()=>{
 const mock=new ScormMock(),api=createScormAPI(mock);api.initialize();let updates=0;const off=api.subscribe(()=>updates++);api.write('cmi.success_status','passed');api.write('cmi.suspend_data','private-progress');mock.rejectCommit=true;assert.equal(api.commit(),false);let d=api.diagnostics();assert.equal(d.values['cmi.success_status'],'passed');assert.equal(d.lastCommit.ok,false);assert.equal(d.events.at(-1).action,'Commit');assert.equal(d.events.at(-1).ok,false);assert.ok(d.events.some(e=>e.field==='cmi.suspend_data'&&!e.value.includes('private-progress')));mock.rejectCommit=false;assert.equal(api.commit(),true);assert.equal(api.diagnostics().lastCommit.ok,true);off();const before=updates;for(let i=0;i<300;i++)api.write('cmi.location','block-'+i);d=api.diagnostics();assert.equal(d.events.length,250);assert.equal(updates,before);assert.ok(d.serial>300);
});

test('custom code iframe debug messages require the matching window and private render channel',async()=>{const {applyCodeMessage,sandboxSource}=await import('../public/code-runtime.js'),source={},frame={contentWindow:source,style:{}},event={source,data:{type:'course-studio:debug-toggle',channel:'mine'}};let toggles=0;assert.equal(applyCodeMessage(frame,event,'mine',true,undefined,()=>toggles++),true);assert.equal(toggles,1);for(const e of [{...event,source:{}},{...event,data:{...event.data,channel:'other'}}])assert.equal(applyCodeMessage(frame,e,'mine',true,undefined,()=>toggles++),false);assert.equal(applyCodeMessage(frame,event,'mine',true),false);assert.equal(toggles,1);assert.match(sandboxSource(),/course-studio:debug-toggle/);});
