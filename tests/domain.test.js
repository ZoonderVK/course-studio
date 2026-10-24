import test from 'node:test';
import assert from 'node:assert/strict';
import {addFinalTest,newCourse,newBlock,demoCourse,validateCourse,themes,registerBlock,blockRegistry} from '../src/domain/course.js';
test('single longread and chapter course share a valid contract',()=>{for(const mode of ['single','chapters'])assert.deepEqual(validateCourse(newCourse('Курс',mode)),[]);assert.deepEqual(validateCourse(demoCourse()),[]);});
test('all shipped block types and themes validate',()=>{for(const theme of Object.values(themes)){const c=newCourse();c.theme={...theme};for(const type of blockRegistry.keys()){if(blockRegistry.get(type).structureOnly)addFinalTest(c);else c.chapters[0].blocks.push(newBlock(type));}assert.deepEqual(validateCourse(c),[]);}});
test('invalid links, duplicated ids, unsafe styles and unsupported versions are rejected',()=>{
 const c=newCourse();const b=newBlock('image');c.chapters[0].blocks=[b];b.content.src='javascript:alert(1)';assert.ok(validateCourse(c).some(e=>e.path.endsWith('content')));
 b.content.src='';b.style={background:'url(javascript:alert(1))'};assert.ok(validateCourse(c).some(e=>e.path.endsWith('style')));
 b.style={};b.id=c.id;assert.ok(validateCourse(c).some(e=>e.message.includes('уникальный')));
 c.schemaVersion=2;assert.ok(validateCourse(c).some(e=>e.path==='schemaVersion'));
});
test('single mode cannot silently discard chapters',()=>{const c=demoCourse();c.mode='single';assert.ok(validateCourse(c).some(e=>e.path==='chapters'));});
test('malformed nested content returns diagnostics rather than throwing',()=>{
 for(const value of [null,undefined,[],1,'text',{}])assert.doesNotThrow(()=>validateCourse(value));
 for(const type of blockRegistry.keys())for(const value of [null,{},[],{items:[null]}]){const c=newCourse(),b=newBlock(type);b.content=value;c.chapters[0].blocks=[b];assert.ok(validateCourse(c).length);}
});
test('a block can override selected theme tokens without copying the whole theme',()=>{const c=newCourse();const b=newBlock('text');b.style={radius:0,shadow:'none',surface:'#ffaa55',padding:48};c.chapters[0].blocks=[b];assert.deepEqual(validateCourse(c),[]);});
test('extensions reject collisions and incomplete definitions',()=>{assert.throws(()=>registerBlock({type:'text'}));assert.throws(()=>registerBlock({type:'new-type'}));});
