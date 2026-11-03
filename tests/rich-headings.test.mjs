import test from 'node:test';import assert from 'node:assert/strict';
import {validRichDoc,richPlainText,readRichDOM,formatRichParagraphs,moveRichParagraphs,applyRichMark,unifyTextContent} from '../public/rich-model.js';
import {newCourse,newBlock,validateCourse,duplicateChapter} from '../public/core.js';
const p=text=>({runs:[{text,marks:{}}]});
test('heading conversion preserves mixed marks, neighbouring paragraphs and plain text',()=>{
 const doc=[p('Вступление'),{align:'right',runs:[{text:'Заголовок',marks:{bold:true,link:'https://example.org'}}]},p('Продолжение')],start=doc[0].runs[0].text.length+2;
 const next=formatRichParagraphs(doc,start,start+4,{type:'h2',fontSize:42});assert.deepEqual(next[0],doc[0]);assert.deepEqual(next[2],doc[2]);assert.equal(next[1].type,'h2');assert.equal(next[1].fontSize,42);assert.deepEqual(next[1].runs,doc[1].runs);assert.equal(richPlainText(next),richPlainText(doc));assert.equal(doc[1].type,undefined);
 const marked=applyRichMark(next,start,start+4,'note','Справка');assert.equal(marked[1].fontSize,42);assert.equal(marked[1].type,'h2');assert.equal(formatRichParagraphs(next,start,start,{type:'p',fontSize:null})[1].fontSize,undefined);
});
test('paragraph moves retain semantic formatting and move the selection with the text',()=>{
 const doc=[p('AAA'),{...p('BBBB'),type:'h1',fontSize:48},p('CC'),p('D')];const moved=moveRichParagraphs(doc,5,9,-1);assert.equal(richPlainText(moved.doc),'BBBB\n\nAAA\n\nCC\n\nD');assert.deepEqual(moved.doc[0],doc[1]);assert.equal(moved.from,0);assert.equal(moved.to,4);const restored=moveRichParagraphs(moved.doc,0,4,1);assert.deepEqual(restored.doc,doc);assert.equal(restored.from,5);assert.deepEqual(moveRichParagraphs(doc,0,0,-1).doc,doc);
 const group=moveRichParagraphs(doc,5,13,1);assert.equal(richPlainText(group.doc),'AAA\n\nD\n\nBBBB\n\nCC');assert.deepEqual(doc[1],{...p('BBBB'),type:'h1',fontSize:48});
});
test('DOM serialization keeps native heading types and explicit sizes without importing CSS',()=>{
 const text=s=>({nodeType:3,nodeValue:s}),node=(tag,children,style={},attrs={})=>({nodeType:1,tagName:tag,childNodes:children,style,getAttribute:key=>attrs[key]||null});
 const doc=readRichDOM(node('DIV',[node('P',[text('Текст')]),node('H2',[node('STRONG',[text('Раздел')])],{fontSize:'42px'}),node('P',[text('Ещё текст')]) ]));assert.equal(doc[1].type,'h2');assert.equal(doc[1].fontSize,42);assert.equal(doc[1].runs[0].marks.bold,true);assert.equal(doc[0].type,undefined);assert.equal(doc[2].type,undefined);assert.equal(richPlainText(doc),'Текст\n\nРаздел\n\nЕщё текст');assert.equal(readRichDOM(node('H2',[text('Локально')],{fontSize:'40px'}))[0].fontSize,40);
});
test('paragraph and theme extensions reject unsafe values while old sources remain valid',()=>{
 const c=newCourse();c.chapters[0].blocks=[newBlock('text')];assert.deepEqual(validateCourse(c),[]);for(const type of ['script','h7','<h1>'])assert.equal(validRichDoc([{...p('x'),type}]),false);for(const fontSize of [0,11,97,24.5,'24px',NaN])assert.equal(validRichDoc([{...p('x'),fontSize}]),false);
 c.theme.h1Size=48;c.theme.h2Size=36;c.theme.h3Size=28;c.chapters[0].blocks[0].content.rich={body:[{...p('Заголовок'),type:'h1',fontSize:50},p('Текст')]};c.chapters[0].blocks[0].content.body=richPlainText(c.chapters[0].blocks[0].content.rich.body);assert.deepEqual(validateCourse(c),[]);const copy=duplicateChapter(c,c.chapters[0].id);assert.deepEqual(copy.blocks[0].content,c.chapters[0].blocks[0].content);assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(c))),[]);c.theme.h2Size=100;assert.ok(validateCourse(c).length);
});

test('explicit legacy conversion retains title and body formatting without mutating the source',()=>{
 const content={heading:'Старый заголовок',body:'Первый\n\nВторой',rich:{heading:[{align:'center',fontSize:38,runs:[{text:'Старый заголовок',marks:{color:'#123456'}}]}],body:[p('Первый'),{...p('Второй'),type:'h3'}]}};
 const next=unifyTextContent(content);assert.equal(next.heading,'');assert.equal(next.rich.body[0].type,'h2');assert.equal(next.rich.body[0].fontSize,38);assert.equal(next.rich.body[0].align,'center');assert.deepEqual(next.rich.body[0].runs,content.rich.heading[0].runs);assert.equal(next.body,'Старый заголовок\n\nПервый\n\nВторой');assert.deepEqual(unifyTextContent(next),next);assert.equal(content.heading,'Старый заголовок');
});
