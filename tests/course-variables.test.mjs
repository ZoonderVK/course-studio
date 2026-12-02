import test from 'node:test';
import assert from 'node:assert/strict';
import {newBlock,newCourse,validateCourse,copyChapterToCourse} from '../public/core.js';
import {createCourseProgress} from '../public/learning-state.js';
import {createScormAPI} from '../public/scorm-api.js';
import {courseVariableResolver,validCourseVariables} from '../public/course-variables-model.js';
import {changeCourseVariable,courseVariableUses} from '../public/course-variables-author.js';

test('typed variables use course locale, learner context and a non-recursive text substitution',()=>{
 const course=newCourse('Продажи');
 course.variables=[{name:'Процент премии',type:'percent',value:7.5},{name:'Price',type:'currency',currency:'RUB',value:1999},{name:'Literal',type:'text',value:'<b>{{LearnerName}}</b>'}];
 const resolve=courseVariableResolver(course,0,{learnerName:'Анна',now:new Date(2026,0,2,12,30)});
 assert.equal(resolve('{{CourseTitle}} · {{ChapterNumber}} · {{процент премии}} · {{LearnerName}}'),'Продажи · 1 · '+new Intl.NumberFormat('ru',{style:'percent',maximumFractionDigits:8}).format(.075)+' · Анна');
 assert.equal(resolve('{{Literal}}/{{LearnerId}}/{{Missing}}'),'<b>{{LearnerName}}</b>//{{Missing}}');
 assert.equal(resolve('{{CurrentDate}}'),new Intl.DateTimeFormat('ru',{dateStyle:'medium'}).format(new Date(2026,0,2,12,30)));
 assert.equal(validCourseVariables([...course.variables,{name:'LearnerName',type:'text',value:'x'}]),false);
 assert.equal(validCourseVariables([{name:'Дата',type:'date',value:'2026-02-31'}]),false);
 assert.deepEqual(validateCourse(course),[]);
});

test('renaming updates plain and split rich placeholders; value edits preserve learner resume',()=>{
 const course=newCourse('Курс'),block=newBlock('text');
 const item={name:'Price',type:'number',value:10};
 course.variables=[item];
 block.content.heading='Цена {{ Price }}';
 block.content.body='Сумма {{Price}}';
 block.content.rich={body:[{runs:[{text:'Сумма {{Pr',marks:{bold:true}},{text:'ice}}',marks:{italic:true}}]}]};
 course.chapters[0].blocks.push(block);
 const progress=createCourseProgress(course);progress.see(block.id);
 const snapshot=progress.snapshot();
 assert.equal(courseVariableUses(course,'price').length,2);
 changeCourseVariable(course,{...item,value:12},item);
 assert.deepEqual(createCourseProgress(course,snapshot).snapshot().seen,[block.id]);
 changeCourseVariable(course,{...item,name:'Цена'},course.variables[0]);
 assert.equal(block.content.heading,'Цена {{Цена}}');
 assert.equal(block.content.body,'Сумма {{Цена}}');
 assert.equal(courseVariableUses(course,'Price').length,0);
 assert.equal(courseVariableUses(course,'Цена').length,2);
});

test('SCORM 1.2 reads learner identity from core fields',()=>{
 const fields={'cmi.core.student_name':'Анна','cmi.core.student_id':'user-19'};
 const api=createScormAPI({LMSInitialize:()=> 'true',LMSGetLastError:()=> '0',LMSGetValue:key=>fields[key]||''},{format:'scorm12'});
 assert.equal(api.initialize(),true);
 assert.equal(api.read('cmi.learner_name'),'Анна');
 assert.equal(api.read('cmi.learner_id'),'user-19');
});

test('copying a chapter carries its variables across courses and handles name collisions',()=>{
 const source=newCourse('Источник'),target=newCourse('Приёмник'),chapter=source.chapters[0],block=newBlock('text');
 block.content.body='Ставка: {{Rate}}';chapter.blocks.push(block);
 source.variables=[{name:'Rate',type:'percent',value:8}];
 target.variables=[{name:'RATE',type:'percent',value:5}];
 const {course,chapter:copy}=copyChapterToCourse(source,target,chapter.id);
 assert.equal(copy.blocks[0].content.body,'Ставка: {{Rate 2}}');
 assert.equal(course.variables[1].value,8);
 assert.equal(target.variables.length,1);
});
