import test from 'node:test';
import assert from 'node:assert/strict';
import {newCourse,newBlock,newAccordionPart,ensureAccordionIds,duplicateAccordionItem,mediaUsage,replaceMedia,removeCourseAsset,validateCourse,contentTarget} from '../public/core.js';
import {createHistory} from '../public/history.js';
import {assetIdentity} from '../public/asset-utils.js';
const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
test('legacy introductory text becomes a movable styled part without losing rich text or media; normalization is idempotent',()=>{
 const c=newCourse(),block=newBlock('accordion'),rich=[{runs:[{text:'Вводный текст',marks:{bold:true}}]}];block.content.items[0].body='Вводный текст';block.content.items[0].rich={body:rich};block.content.items[0].parts=[{...newAccordionPart('image'),src:'asset:'+id,style:{surface:'#ffeedd',radius:12,shadow:'soft',borderWidth:2}}];c.assets=[{id,name:'photo.png',mime:'image/png'}];c.chapters[0].blocks=[block];
 assert.equal(ensureAccordionIds(block.content),true);const first=block.content.items[0];assert.equal(first.body,'');assert.deepEqual(first.parts[0].rich.body,rich);assert.equal(first.parts[1].src,'asset:'+id);assert.equal(ensureAccordionIds(block.content),false);
 const before=structuredClone(first);assert.equal(duplicateAccordionItem(block.content,0),true);const copy=block.content.items[1];assert.notEqual(copy.id,first.id);assert.notEqual(copy.parts[0].id,first.parts[0].id);assert.equal(copy.parts[1].src,first.parts[1].src);assert.equal(c.assets.length,1);copy.parts[1].style.radius=32;assert.deepEqual(first,before);assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(c))),[]);
});
test('nested callout content, rich formatting, styles and media replacements roundtrip safely',()=>{
 const c=newCourse(),b=newBlock('accordion');ensureAccordionIds(b.content);c.chapters[0].blocks=[b];const callout=newAccordionPart('callout');callout.style={surface:'#fff0aa',borderWidth:2,borderColor:'#994477',radius:20,shadow:'bold'};callout.rich={heading:[{runs:[{text:callout.heading,marks:{italic:true}}]}]};b.content.items[0].parts.push(callout,{...newAccordionPart('image'),src:'asset:'+id});c.cover={src:'asset:'+id,alt:'',layout:'overlay'};b.content.customArrow='asset:'+id;c.assets=[{id,name:'image.png',mime:'image/png'},{id:other,name:'other.png',mime:'image/png'}];
 assert.equal(contentTarget(b.content,'items.0.parts.1.heading').holder,callout);assert.deepEqual(validateCourse(c),[]);assert.equal(mediaUsage(c,'asset:'+id).length,3);assert.equal(replaceMedia(c,'asset:'+id,'asset:'+other),3);assert.equal(mediaUsage(c,'asset:'+other).length,3);removeCourseAsset(c,other);assert.equal(mediaUsage(c,'asset:'+other).length,0);assert.equal(c.assets.length,1);assert.deepEqual(validateCourse(c),[]);
 callout.style.surface='url(evil)';assert.ok(validateCourse(c).length);
});
test('history scrubs deleted media from undo and redo while retaining other course edits',()=>{
 const c=newCourse('First'),h=createHistory();c.assets=[{id,name:'x.png',mime:'image/png'}];const image=newBlock('image');image.content.src='asset:'+id;c.chapters[0].blocks=[image];h.reset(c);c.title='Second';h.commit(c);c.chapters[0].blocks[0].content.src='';h.commit(c);h.rewrite(doc=>removeCourseAsset(doc,id));const old=h.undo();assert.equal(old.title,'First');assert.equal(old.assets.length,0);assert.equal(old.chapters[0].blocks[0].content.src,'');assert.equal(h.redo().title,'Second');assert.equal(h.canRedo,false);
});
test('file identity depends on bytes and course, not filename, and is stable across concurrent uploads',async()=>{
 const bytes=new Uint8Array([1,2,3]);const identities=await Promise.all(Array.from({length:8},()=>assetIdentity(id,bytes)));assert.equal(new Set(identities).size,1);assert.match(identities[0],/^[a-f0-9]{8}-[a-f0-9]{4}-5[a-f0-9]{3}-8[a-f0-9]{3}-[a-f0-9]{12}$/);assert.notEqual(await assetIdentity(other,bytes),identities[0]);assert.notEqual(await assetIdentity(id,new Uint8Array([1,2,4])),identities[0]);
});
