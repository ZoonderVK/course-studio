import test from 'node:test';
import assert from 'node:assert/strict';
import {readRichDOM,richPlainText,toggleRichList,validRichDoc} from '../public/rich-model.js';
import {newBlock,newCourse,validateCourse} from '../public/core.js';

const paragraph=(text,marks={})=>({runs:[{text,marks}]});

test('inline lists convert only selected paragraphs and preserve rich formatting, plain text and course compatibility',()=>{
 const original=[paragraph('Intro'),paragraph('First',{bold:true,link:'https://example.org/'}),paragraph('Second'),paragraph('End')];
 const from=7,to=20;
 const numbered=toggleRichList(original,from,to,'ol');
 assert.deepEqual(numbered.map(p=>p.list),[undefined,'ol','ol',undefined]);
 assert.deepEqual(numbered[1].runs,original[1].runs);
 assert.equal(richPlainText(numbered),richPlainText(original));
 const bullets=toggleRichList(numbered,from,to,'ul');
 assert.deepEqual(bullets.map(p=>p.list),[undefined,'ul','ul',undefined]);
 assert.deepEqual(toggleRichList(bullets,from,to,'ul'),original);
 assert.equal(toggleRichList(original,23,23,'ol').at(-1).list,'ol');
 const course=newCourse(),block=newBlock('text');
 course.chapters[0].blocks=[block];
 block.content.rich={body:bullets};
 block.content.body=richPlainText(bullets);
 assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(course))),[]);
 assert.equal(validRichDoc([{...paragraph('X'),list:'script'}]),false);
});

test('DOM serialization preserves mixed lists, empty list items, and plain paragraphs without merging them',()=>{
 const text=nodeValue=>({nodeType:3,nodeValue});
 const node=(tagName,...childNodes)=>({nodeType:1,tagName,childNodes,getAttribute:()=>null});
 const doc=readRichDOM(node('DIV',node('P',text('Intro')),node('OL',node('LI',node('B',text('First'))),node('LI',node('BR'))),node('UL',node('LI',text('Second'))),node('DIV',text('End'))));
 assert.deepEqual(doc,[paragraph('Intro'),{...paragraph('First',{bold:true}),list:'ol'},{runs:[],list:'ol'},{...paragraph('Second'),list:'ul'},paragraph('End')]);
});
