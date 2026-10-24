import test from 'node:test';
import assert from 'node:assert/strict';
import {newCourse,newBlock,validateCourse,contentTarget,safeMedia} from '../public/core.js?v=nested-lists-55';
import {newQuestion,validCheckTest,questionFeedback} from '../public/assessment-model.js';
import {moveAssessmentUnit,copyQuestion,copyAnswer,deleteQuestion,deleteAnswer,customizeQuestionFeedback} from '../public/assessment-authoring.js';
const rich=text=>[{align:'center',runs:[{text,marks:{bold:true}}]}];
test('question and answer copies preserve content/media, use fresh IDs and keep single-choice keys valid',()=>{
 const c=newBlock('check-test').content,q=c.questions[0];q.image='https://example.org/question.png';q.rich={prompt:rich(q.prompt)};q.options[0].image=q.image;q.options[0].rich={body:rich(q.options[0].body)};
 const a=copyAnswer(q,0);assert.equal(a.correct,false);assert.equal(a.image,q.image);assert.deepEqual(a.rich,q.options[0].rich);assert.notEqual(a.id,q.options[0].id);a.rich.body[0].runs[0].text='Копия';assert.notDeepEqual(a.rich,q.options[0].rich);
 const copy=copyQuestion(c,0);assert.notEqual(copy.id,q.id);assert.deepEqual(copy.rich,q.rich);assert.ok(copy.options.every(o=>!q.options.some(original=>original.id===o.id)));assert.equal(validCheckTest(c,safeMedia),true);
 const multiple=newQuestion('multiple');assert.equal(copyAnswer(multiple,0).correct,true);assert.equal(multiple.options.filter(o=>o.correct).length,2);
});
test('reorder and delete preserve identity and at least one correct answer without invalid short lists',()=>{
 const c=newBlock('check-test').content,q=c.questions[0],next=newQuestion();c.questions.push(next);assert.equal(moveAssessmentUnit(c.questions,1,-1),true);assert.equal(c.questions[0],next);assert.equal(moveAssessmentUnit(c.questions,0,-1),false);assert.equal(moveAssessmentUnit(c.questions,0,5),false);
 const copied=copyAnswer(q,0);assert.equal(moveAssessmentUnit(q.options,1,1),true);assert.equal(q.options[2],copied);assert.equal(deleteAnswer(q,0),true);assert.equal(q.options.some(o=>o.correct),true);assert.equal(deleteAnswer(q,0),false);assert.equal(deleteQuestion(c,0),true);assert.equal(deleteQuestion(c,0),false);assert.equal(validCheckTest(c,safeMedia),true);
 const many=newQuestion('multiple');while(many.options.length<20)copyAnswer(many,0);assert.equal(copyAnswer(many,0),null);while(c.questions.length<100)c.questions.push(newQuestion());assert.equal(copyQuestion(c,0),null);
});
test('inline individual feedback adopts both inherited messages once, preserving the unedited message and formatting',()=>{
 const c=newBlock('check-test').content,q=c.questions[0];c.correctFeedback='Общий верный';c.incorrectFeedback='Общий неверный';c.rich={incorrectFeedback:rich(c.incorrectFeedback)};customizeQuestionFeedback(c,q);assert.equal(q.feedback,'custom');assert.equal(q.correctFeedback,c.correctFeedback);assert.equal(q.incorrectFeedback,c.incorrectFeedback);assert.deepEqual(q.rich.incorrectFeedback,c.rich.incorrectFeedback);assert.notEqual(q.rich.incorrectFeedback,c.rich.incorrectFeedback);
 q.correctFeedback='Свой верный';customizeQuestionFeedback(c,q);assert.equal(q.correctFeedback,'Свой верный');assert.equal(questionFeedback(c,q,true),'Свой верный');c.feedbackMode='common';assert.equal(questionFeedback(c,q,true),'Общий верный');c.feedbackMode='off';assert.equal(questionFeedback(c,q,true),null);
});
test('inline text paths are bounded to question content and rich text roundtrips in the shared server contract',()=>{
 const course=newCourse(),block=newBlock('check-test');course.chapters[0].blocks=[block];const c=block.content,q=c.questions[0];
 for(const [path,holder,key]of [['title',c,'title'],['intro',c,'intro'],['questions.0.prompt',q,'prompt'],['questions.0.correctFeedback',q,'correctFeedback'],['questions.0.incorrectFeedback',q,'incorrectFeedback'],['questions.0.options.0.body',q.options[0],'body']]){assert.deepEqual(contentTarget(c,path),{holder,key});holder.rich||={};holder.rich[key]=rich(holder[key]);}
 assert.deepEqual(validateCourse(course),[]);for(const path of ['questions.0.options.0.correct','questions.0.image','questions.0.type','questions.__proto__.prompt','questions.100.prompt'])assert.equal(contentTarget(c,path),null);
 q.options[0].rich={body:[{runs:[{text:'bad',marks:{link:'javascript:alert(1)'}}]}]};assert.ok(validateCourse(course).length);
});
