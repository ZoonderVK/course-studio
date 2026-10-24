import test from 'node:test';
import assert from 'node:assert/strict';
import {newCourse,newBlock,registerBlock,validateCourse} from '../public/core.js?v=nested-lists-55';
import {newQuestion} from '../public/assessment-model.js';
import {courseTests,findCourseTest,updateCourseTest,removeCourseTest} from '../public/test-library-model.js?v=nested-lists-55';
import {createHistory} from '../public/history.js?v=nested-lists-55';
test('library finds all chapter tests with stable identity, location and question-type counts',()=>{
 const c=newCourse('Курс'),a=newBlock('check-test'),b=newBlock('check-test');a.content.questions.push(newQuestion('matching'),newQuestion('matching'));a.content.attemptLimit=null;c.chapters[0].blocks=[newBlock('text'),a];c.chapters.push({id:crypto.randomUUID(),title:'Вторая глава',description:'',blocks:[b]});const entries=courseTests(c);assert.equal(entries.length,2);assert.equal(entries[0].questionCount,3);assert.equal(entries[0].typeLabel,'Промежуточный тест');assert.equal(entries[0].attemptLimit,null);assert.equal(entries[0].blockIndex,1);assert.match(entries[0].location,/блок 2/);assert.equal(entries[0].questionTypes.find(t=>t.type==='matching').count,2);assert.equal(entries[1].chapterTitle,'Вторая глава');assert.equal(findCourseTest(c,entries[0]).block,a);
});
test('editing applies to the existing test only, supports reordering and rejects stale overwrites',()=>{
 const c=newCourse(),a=newBlock('check-test'),b=newBlock('check-test');c.chapters[0].blocks=[a,b];const [entry]=courseTests(c),original=JSON.stringify(a),draft=structuredClone(a);draft.content.title='Из библиотеки';draft.content.questions.push(newQuestion('sorting'));assert.equal(a.content.title===draft.content.title,false);c.chapters[0].blocks.reverse();assert.equal(updateCourseTest(c,entry,draft,original),true);assert.equal(c.chapters[0].blocks[0],b);assert.equal(c.chapters[0].blocks[1].id,a.id);assert.equal(c.chapters[0].blocks[1].content.title,'Из библиотеки');assert.equal(c.chapters[0].blocks.length,2);assert.deepEqual(validateCourse(c),[]);assert.equal(updateCourseTest(c,entry,draft,original),false);assert.equal(findCourseTest({...c,id:crypto.randomUUID()},entry),null);
});
test('deletion removes the test from the correct chapter, preserves assets and is undoable',()=>{
 const c=newCourse(),a=newBlock('check-test'),b=newBlock('text');c.chapters[0].blocks=[b,a];c.assets=[{id:crypto.randomUUID(),name:'image.png',mime:'image/png'}];const entry=courseTests(c)[0],h=createHistory();h.reset(c);assert.equal(removeCourseTest(c,entry),true);h.commit(c);assert.deepEqual(c.chapters[0].blocks,[b]);assert.equal(c.assets.length,1);assert.equal(courseTests(c).length,0);assert.equal(removeCourseTest(c,entry),false);assert.equal(updateCourseTest(c,entry,a),false);assert.equal(courseTests(h.undo()).length,1);
});
test('future assessment definitions provide their own library type label through the common registry',()=>{
 registerBlock({type:'library-final-fixture',label:'Тест',assessment:true,assessmentKind:'final',assessmentLabel:'Итоговый тест',group:'Интерактив',defaults:()=>newBlock('check-test').content,fields:[],validate:()=>true,render:'check-test'});const c=newCourse();c.chapters[0].blocks=[newBlock('library-final-fixture')];assert.equal(courseTests(c)[0].type,'final');assert.equal(courseTests(c)[0].typeLabel,'Итоговый тест');
});
