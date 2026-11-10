import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {newCourse,newBlock,validateCourse,blockRegistry,newAccordionPart} from '../public/core.js';
import {sourceResponse,completeSourceLibrary} from '../src/server/source-export.js';
import {readSourceFile,restoreSource} from '../public/source-import.js';
import {zipSync,strToU8} from '../public/vendor/fflate.js';
const file=(bytes,name='course.json')=>new File([bytes],name);
const kit=JSON.parse(readFileSync(new URL('../public/course-studio-ai-guide.json',import.meta.url),'utf8'));
test('AI kit covers all AI-enabled blocks, declares manual-only simulations and ships an executable validator',async()=>{
 assert.deepEqual(kit.blockCatalog.map(x=>x.type),[...blockRegistry.keys()].filter(type=>!kit.manualOnlyBlockTypes.includes(type)));assert.deepEqual(kit.manualOnlyBlockTypes,['software-simulation']);assert.equal(kit.assessments.questionCatalog.length,7);assert.equal(kit.nestedContent.kinds.length,6);
 const dir=mkdtempSync(join(tmpdir(),'cs-ai-'));try{const path=join(dir,'validator.mjs');writeFileSync(path,kit.validator.source);const {validateCourse:validate}=await import(pathToFileURL(path));
  for(const k of ['minimalExample','referenceCourse','entryExample','richHeadingsExample'])assert.deepEqual(validate(kit[k].course),[]);
  for(const b of kit.blockCatalog){const c=structuredClone(kit.minimalExample.course);c.chapters[0].blocks=[b.template];if(b.structureOnly)c.chapters[0].kind='final-test';assert.deepEqual(validate(c),[],b.type);}
  const c=structuredClone(kit.minimalExample.course),b=newBlock('check-test');b.content.questions=kit.assessments.questionCatalog.map(q=>q.template);c.chapters[0].blocks=[b];assert.deepEqual(validate(c),[]);
  for(const type of ['accordion','tabs','steps','flip-cards']){const b=newBlock(type),parts=kit.nestedContent.kinds.map(x=>x.template);if(type==='steps')b.content.steps[0].parts=parts;else if(type==='flip-cards')b.content.cards[0].front.parts=parts;else b.content.items[0].parts=parts;c.chapters[0].blocks=[b];assert.deepEqual(validate(c),[],type);}
  c.mode='single';c.chapters.push(structuredClone(c.chapters[0]));assert.ok(validate(c).length);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('full source streams JSON and ZIP with used, unused and DB-only files; restore retains bytes, names and links',async()=>{
 const original=structuredClone(kit.entryExample.course),files=new Map(),rows=[];
 for(const [name,mime,bytes]of [['схема.png','image/png',new Uint8Array([137,80,78,71])],['памятка.xlsx','application/octet-stream',new Uint8Array([80,75,3,4])],['ролик.mp4','video/mp4',new Uint8Array([1,2,3,4,5])]]){const id=crypto.randomUUID();rows.push({id,name,mime,course_id:original.id});files.set(id,bytes);}
 original.assets=rows.slice(0,2).map(({id,name,mime})=>({id,name,mime}));original.chapters[0].blocks.find(b=>b.type==='image').content.src='asset:'+rows[0].id;
 let scope;const full=await completeSourceLibrary(original,async(sql,id)=>{scope=id;return rows;});assert.equal(scope,original.id);assert.equal(full.assets.length,3);assert.equal(original.assets.length,2);
 for(const format of ['json','source-zip']){let read=0;const response=sourceResponse(full,{get:async(sql,id,courseId)=>{assert.equal(courseId,full.id);return rows.find(r=>r.id===id);},readAsset:async row=>{read++;return {arrayBuffer:async()=>files.get(row.id).buffer};}},{format});assert.match(response.headers.get('content-disposition'),/attachment/);const prepared=await readSourceFile(file(await response.arrayBuffer(),format==='json'?'source.json':'source.zip'));assert.equal(read,3);assert.equal(prepared.files.size,3);for(const [id,bytes]of files)assert.deepEqual(prepared.files.get(id),bytes);
 let restored,created,uploads=0;const newId=await restoreSource(prepared,{create:async course=>(created=course,{course,revision:1}),upload:async(id,meta,bytes)=>{assert.equal(id,created.id);assert.deepEqual(bytes,files.get(meta.id));uploads++;return {...meta,id:crypto.randomUUID()};},save:async(id,doc,rev)=>{assert.equal(rev,1);restored=doc;},discard:async()=>assert.fail('unexpected rollback')});assert.equal(uploads,3);assert.equal(restored.title,original.title);assert.deepEqual(restored.exportSettings,original.exportSettings);assert.equal(newId,created.id);assert.notEqual(newId,original.id);assert.deepEqual(validateCourse(restored),[]);assert.deepEqual(restored.assets.map(x=>x.name),rows.map(x=>x.name));assert.equal(restored.chapters[0].blocks.at(-1).content.chapterRules[0].chapterId,restored.chapters[1].id);assert.equal(restored.chapters[1].blocks[0].content.questions.at(-1).source.blockId,restored.chapters[0].blocks.at(-1).id);assert.ok(restored.assets.some(a=>'asset:'+a.id===restored.chapters[0].blocks.find(b=>b.type==='image').content.src));}
});
test('restoration preflights limits and rolls back only its new draft on upload/save failure',async()=>{
 const source=structuredClone(kit.minimalExample),id=crypto.randomUUID();source.course.assets=[{id,name:'файл.pdf',mime:'application/octet-stream'}];source.assets=[{id,base64:'YWJj'}];const prepared=await readSourceFile(file(JSON.stringify(source)));let creates=0,discarded=[];const create=async course=>{creates++;return {course,revision:1};},discard=async(id,revision)=>discarded.push([id,revision]);
 await assert.rejects(restoreSource(prepared,{create,maxAssetBytes:2}),/лимит/);await assert.rejects(restoreSource(prepared,{create,maxTotalBytes:2}),/лимит/);assert.equal(creates,0);
 await assert.rejects(restoreSource(prepared,{create,upload:async()=>{throw Error('network');},discard}),/network/);assert.equal(discarded.length,1);
 await assert.rejects(restoreSource(prepared,{create,upload:async()=>({...source.course.assets[0],id:crypto.randomUUID()}),save:async()=>{throw Error('conflict');},discard}),/conflict/);assert.equal(discarded.length,2);assert.notEqual(discarded[0][0],source.course.id);
});
test('invalid source, missing media, hash mismatch and unsafe ZIP are rejected before course creation',async()=>{
 await assert.rejects(readSourceFile(file('null')),/Нужен исходник/);await assert.rejects(readSourceFile(file(JSON.stringify(kit))),/инструкции/);assert.equal((await readSourceFile(file('\uFEFF'+JSON.stringify(kit.minimalExample)))).files.size,0);
 const p=structuredClone(kit.minimalExample),id=crypto.randomUUID();p.course.assets=[{id,name:'missing.pdf',mime:'application/octet-stream'}];await assert.rejects(readSourceFile(file(JSON.stringify(p))),/нет данных/);p.assets=[{id,base64:'YQ==',sha256:'0'.repeat(64)}];await assert.rejects(readSourceFile(file(JSON.stringify(p))),/целостность/);
 const zip=zipSync({'course.json':strToU8(JSON.stringify(kit.minimalExample)),'../bad':new Uint8Array([1])});await assert.rejects(readSourceFile(file(zip,'bad.zip')),/путь/);await assert.rejects(readSourceFile(file(zipSync({'index.html':strToU8('hello')}),'lms.zip')),/course.json/);
 const dup=structuredClone(kit.minimalExample);dup.course.chapters[0].blocks.push(dup.course.chapters[0].blocks[0]);await assert.rejects(readSourceFile(file(JSON.stringify(dup))),/структуру/);
});
test('source export refuses missing declared assets and never silently drops a missing physical file',async()=>{
 const c=newCourse(),id=crypto.randomUUID();c.assets=[{id,name:'важный.pdf',mime:'application/octet-stream'}];await assert.rejects(completeSourceLibrary(c,async()=>[]),/отсутствует/);
 const r=sourceResponse(c,{get:async()=>({id}),readAsset:async()=>null});await assert.rejects(r.arrayBuffer(),/файл/);
});

test('HTTP-compatible SHA-256 matches WebCrypto on empty, padding boundaries and binary media',async()=>{const {portableSha256,sha256Hex}=await import('../public/source-digest.js');for(const size of [0,1,55,56,63,64,65,1000,1024*1024]){const bytes=Uint8Array.from({length:size},(_,i)=>i%251);assert.equal(portableSha256(bytes),await sha256Hex(bytes));}assert.equal(portableSha256(new TextEncoder().encode('abc')),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');});
