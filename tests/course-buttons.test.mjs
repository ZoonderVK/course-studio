import test from 'node:test';
import assert from 'node:assert/strict';
import {addCourseChapter,copyCourseDocument,courseMediaEntries,newAccordionPart,newBlock,newCourse,removeCourseChapter,validateCourse} from '../public/core.js';
import {createStudySession} from '../public/study.js';

import {newCourseButton,copyButtonAppearance} from '../public/course-buttons-model.js';
test('button blocks gate continuation, retain nested assets and remap chapter targets',()=>{
 const course=newCourse('Курс'),chapter=course.chapters[0],target=addCourseChapter(course),block=newBlock('button',course);
 chapter.blocks.push(block);
 const button=block.content.buttons[0],study=createStudySession();
 assert.ok(study.isRequired(block));
 assert.equal(study.visit(block,0).complete,true);
 button.action='chapter';button.chapterId=target.id;
 assert.equal(study.isRequired(block),false);
 const duplicate=copyCourseDocument(course).course;
 assert.equal(duplicate.chapters[0].blocks[0].content.buttons[0].chapterId,duplicate.chapters[1].id);
 removeCourseChapter(course,target.id);
 assert.equal(button.chapterId,'');
 button.action='hint';button.image='https://example.org/button.png';button.hoverImage='https://example.org/hover.png';
 const part=newAccordionPart('image');part.src='https://example.org/hint.png';button.hint.parts.push(part);
 assert.deepEqual(validateCourse(course),[]);
 assert.equal(courseMediaEntries(course).filter(e=>e.holder[e.key].startsWith('https://')).length,3);
 button.url='javascript:alert(1)';assert.notEqual(validateCourse(course).length,0);
});

test('copying appearance preserves distinct actions and keeps styles independently editable',()=>{
 const first=newCourseButton(),second=newCourseButton();
 first.appearance.background='#224499';first.hoverImage='https://example.org/hover.png';
 Object.assign(second,{action:'link',label:'Открыть сайт',url:'https://example.org/'});
 copyButtonAppearance(first,[first,second]);
 assert.equal(second.appearance.background,'#224499');
 assert.equal(second.hoverImage,first.hoverImage);
 assert.equal(second.action,'link');
 assert.equal(second.label,'Открыть сайт');
 assert.equal(second.url,'https://example.org/');
 second.appearance.background='#221133';
 assert.equal(first.appearance.background,'#224499');
});
