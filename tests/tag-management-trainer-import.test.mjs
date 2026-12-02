import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from './helpers/mysql.mjs';
import {newCourse,newBlock,validateCourse} from '../public/core.js';
import {trainerPackageErrors} from '../public/trainer-import-model.js';
import {advanceTrainer,trainerResult,trainerWarnings} from '../public/trainer-model.js';
import {zipSync,strToU8} from '../public/vendor/fflate.js';
const guide=JSON.parse(readFileSync(new URL('../public/course-studio-trainer-ai-guide.json',import.meta.url)));

test('trainer AI contract has stock characters, autonomous validator and meaningful pass/fail routes',async()=>{
 assert.equal(guide.stockCatalog.characters.length,12);assert.equal(guide.stockCatalog.locations.length,4);assert.deepEqual(trainerPackageErrors(guide.nativeTemplate),[]);assert.deepEqual(trainerPackageErrors(guide.example),[]);
 const c=guide.example.course.chapters[0].blocks[0].content;assert.equal(c.characters.length,2);assert.deepEqual(trainerWarnings(c),[]);
 for(const [good,expected]of [[true,true],[false,false]]){let state={cardId:c.startId,earned:[]};for(let steps=0;steps<20&&!trainerResult(c,state).finished;steps++){const card=c.cards.find(n=>n.id===state.cardId),answer=card.type==='choice'?[...card.answers].sort((a,b)=>good?b.points-a.points:a.points-b.points)[0]:null;state=advanceTrainer(c,state,answer?.id);}assert.equal(trainerResult(c,state).finished,true);assert.equal(trainerResult(c,state).passed,expected);}
 const validator=await import('data:text/javascript;base64,'+Buffer.from(guide.validator.source).toString('base64'));assert.deepEqual(validator.trainerPackageErrors(guide.example),[]);const corrupt=structuredClone(guide.example);corrupt.assets[0].stock='../outside';assert.ok(validator.trainerPackageErrors(corrupt).length);assert.match(guide.promptTemplate,/несколько разных персонажей/);
});
test('image vertical alignment is optional and validated for standalone and nested content',()=>{
 const c=newCourse(),image=newBlock('image'),tabs=newBlock('tabs');c.chapters[0].blocks=[image,tabs];assert.deepEqual(validateCourse(c),[]);
 for(const alignment of ['top','center','bottom']){image.content.verticalAlign=alignment;tabs.content.items[0].parts=[{kind:'image',id:crypto.randomUUID(),style:{},src:'',alt:'',caption:'',body:'Текст',layout:'right',verticalAlign:alignment}];assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(c))),[]);}
 image.content.verticalAlign='middle';assert.ok(validateCourse(c).length);
});
test('tag bulk actions enforce roles, snapshots, revisions and independent catalogs; trainer import resolves stock atomically',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'studio-tag-trainer-')),app=await createApp({dbFile:join(dir,'studio.sqlite'),setupToken:'test-tag-trainer-import-setup-token',secure:false});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+app.server.address().port,admin={},author={},viewer={},outsider={};
 async function api(path,{method='GET',body,raw,headers={},session=admin}={}){const r=await fetch(base+'/api'+path,{method,headers:{Origin:base,...(session.cookie?{Cookie:session.cookie}:{}),...(session.csrf?{'X-CSRF-Token':session.csrf}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:raw??(body!==undefined?JSON.stringify(body):undefined)});if(r.headers.get('set-cookie'))session.cookie=r.headers.get('set-cookie').split(';')[0];const data=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());if(data.csrf)session.csrf=data.csrf;return {status:r.status,data};}
 try{
  assert.equal((await api('/setup',{method:'POST',body:{setupToken:'test-tag-trainer-import-setup-token',name:'Admin',email:'admin@example.test',password:'long-password-admin'}})).status,201);
  for(const [email,session]of [['author@example.test',author],['viewer@example.test',viewer],['other@example.test',outsider]]){await api('/users',{method:'POST',body:{name:email,email,password:'long-password-author',role:'author'}});await api('/login',{method:'POST',session,body:{email,password:'long-password-author'}});}
  const make=async(title,session)=>{const c=newCourse(title);c.tags=['Продажи'];return (await api('/courses',{method:'POST',session,body:{course:c}})).data;};const own=await make('Авторский',author),shared=await make('Общий',admin),readOnly=await make('Только чтение',admin),privateCourse=await make('Закрытый',outsider);
  await api('/courses/'+shared.course.id+'/members',{method:'POST',body:{email:'author@example.test',role:'editor'}});await api('/courses/'+readOnly.course.id+'/members',{method:'POST',body:{email:'author@example.test',role:'viewer'}});await api('/courses/'+readOnly.course.id+'/members',{method:'POST',body:{email:'viewer@example.test',role:'viewer'}});
  await t.test('catalog gives manageable scope and rejects stale bulk changes without touching documents',async()=>{
   let row=(await api('/course-tags/manage',{session:author})).data.find(t=>t.name==='Продажи');assert.equal(row.editableCourses,2);assert.equal(row.readOnlyCourses,1);
   const changed=structuredClone(own.course);changed.description='Новая правка';await api('/courses/'+own.course.id,{method:'PUT',session:author,body:{course:changed,revision:own.revision}});
   assert.equal((await api('/course-tags',{method:'PATCH',session:author,body:{name:row.name,nextName:'Сервис',version:row.version}})).status,409);assert.deepEqual((await api('/courses/'+shared.course.id)).data.course.tags,['Продажи']);
   row=(await api('/course-tags/manage',{session:author})).data.find(t=>t.name==='Продажи');const result=await api('/course-tags',{method:'PATCH',session:author,body:{name:row.name,nextName:'Сервис',version:row.version}});assert.equal(result.status,200);assert.equal(result.data.changedCourses,2);
   assert.deepEqual((await api('/courses/'+own.course.id)).data.course.tags,['Сервис']);assert.equal((await api('/courses/'+own.course.id)).data.course.description,'Новая правка');assert.deepEqual((await api('/courses/'+shared.course.id)).data.course.tags,['Сервис']);assert.deepEqual((await api('/courses/'+readOnly.course.id)).data.course.tags,['Продажи']);assert.deepEqual((await api('/courses/'+privateCourse.course.id)).data.course.tags,['Продажи']);
   assert.equal((await api('/courses/'+shared.course.id,{method:'PUT',body:{course:shared.course,revision:shared.revision}})).status,409);
  });
  await t.test('viewer cannot rename/delete external tags; duplicate names and missing CSRF fail',async()=>{
   const row=(await api('/course-tags/manage',{session:viewer})).data[0];assert.equal(row.canManage,false);assert.equal((await api('/course-tags',{method:'DELETE',session:viewer,body:{name:row.name,version:row.version}})).status,403);
   await api('/course-tags',{method:'POST',session:author,body:{name:'Другой'}});const service=(await api('/course-tags/manage',{session:author})).data.find(t=>t.name==='Сервис');assert.equal((await api('/course-tags',{method:'PATCH',session:author,body:{name:service.name,nextName:'Другой',version:service.version}})).status,409);assert.equal((await api('/course-tags',{method:'DELETE',session:author,headers:{'X-CSRF-Token':''},body:{name:service.name,version:service.version}})).status,403);
   const removed=await api('/course-tags',{method:'DELETE',session:author,body:{name:service.name,version:service.version}});assert.equal(removed.status,200);assert.deepEqual((await api('/courses/'+own.course.id)).data.course.tags,[]);assert.deepEqual((await api('/courses/'+readOnly.course.id)).data.course.tags,['Продажи']);assert.equal((await api('/course-tags',{method:'PATCH',session:author,body:null})).status,400);
  });
  for(const name of ['guide.json','prompt.txt','example.json'])assert.equal((await fetch(base+'/course-studio-trainer-ai-'+name)).status,200);
  await t.test('trainer-only import rejects course and unknown stock before creating a document',async()=>{
   const before=(await api('/courses')).data.length;const native={format:'course-studio',version:1,course:newCourse('Курс'),assets:[]};assert.equal((await api('/trainer-import',{method:'POST',body:native})).status,422);
   const corrupt=structuredClone(guide.example);corrupt.assets[0].stock='0'.repeat(64);assert.equal((await api('/trainer-import',{method:'POST',body:corrupt})).status,422);corrupt.assets[0].stock='../media';assert.equal((await api('/trainer-import',{method:'POST',body:corrupt})).status,422);assert.equal((await api('/courses')).data.length,before);
  });
  await t.test('stock JSON and native ZIP import as trainers with complete owned media and no course pollution',async()=>{
   let result=await api('/trainer-import',{method:'POST',session:author,body:guide.example});assert.equal(result.status,201,JSON.stringify(result.data));assert.equal(result.data.course.kind,'dialogue-trainer');assert.equal(result.data.course.chapters.length,1);assert.deepEqual(validateCourse(result.data.course),[]);assert.notEqual(result.data.course.id,guide.example.course.id);assert.equal(result.data.course.assets.length,guide.example.course.assets.length);
   const asset=result.data.course.assets[0],bytes=await api('/assets/'+asset.id,{session:author});assert.equal(bytes.status,200);assert.ok(bytes.data.length>1000);
   const zip=zipSync({'course.json':strToU8(JSON.stringify(guide.example))});result=await api('/trainer-import',{method:'POST',session:author,raw:zip,headers:{'Content-Type':'application/zip'}});assert.equal(result.status,201,JSON.stringify(result.data));assert.equal(result.data.course.chapters[0].blocks[0].content.cards.length,9);
   const unauthed=await api('/trainer-import',{method:'POST',session:{},body:guide.example});assert.equal(unauthed.status,401);
  });
  await t.test('course import creates editable links for each embedded trainer and preserves its media and rules',async()=>{
   const course=newCourse('Курс с тремя диалогами'),native=guide.example;
   course.assets=structuredClone(native.course.assets);
   const blocks=course.chapters[0].blocks;
   for(const title of ['Встреча','Возражение','Завершение']){
    const block=newBlock('dialogue-trainer');
    block.content={...structuredClone(native.course.chapters[0].blocks[0].content),title};
    block.required=true;block.style={accent:'#aabbcc'};blocks.push(block);
   }
   const imported=await api('/source-import',{method:'POST',session:author,body:{format:'course-studio',version:1,course,assets:native.assets}});
   assert.equal(imported.status,201,JSON.stringify(imported.data));assert.equal(imported.data.createdDialogues,3);
   const target=imported.data.course,linked=target.chapters[0].blocks;
   assert.equal(new Set(linked.map(b=>b.trainerSource.id)).size,3);
   const library=(await api('/courses',{session:author})).data;
   for(const block of linked){
    const doc=library.find(row=>row.id===block.trainerSource.id);
    assert.equal(doc.kind,'dialogue-trainer');assert.equal(doc.title,block.content.title);
   }
   const original=linked[0],trainerPath='/courses/'+original.trainerSource.id;
   const source=(await api(trainerPath,{session:author})).data;
   const scenario=source.course.chapters[0].blocks[0].content;
   const asset=source.course.assets[0];
   assert.ok(asset);assert.ok(!target.assets.some(a=>a.id===asset.id));
   assert.equal((await api('/assets/'+asset.id,{session:author})).status,200);
   assert.equal((await api('/assets/'+asset.id,{session:outsider})).status,404);
   assert.equal(scenario.startId,original.content.startId);
   scenario.cards.find(card=>card.id===scenario.startId).body='Реплика после редактирования';
   assert.equal((await api(trainerPath,{method:'PUT',session:author,body:{course:source.course,revision:source.revision}})).status,200);
   const current=(await api('/courses/'+target.id,{session:author})).data;
   const updated=current.course.chapters[0].blocks[0];
   assert.equal(updated.id,original.id);assert.equal(updated.required,true);assert.deepEqual(updated.style,original.style);
   assert.deepEqual(updated.content.backgrounds,original.content.backgrounds);
   assert.equal(updated.content.startId,original.content.startId);
   assert.equal(updated.content.cards.find(card=>card.id===scenario.startId).body,'Реплика после редактирования');
   assert.deepEqual(current.course.chapters[0].blocks[1],linked[1]);
  });
  await t.test('legacy embedded dialogue can be added once through the course editor',async()=>{
   const foreign=(await api('/trainer-import',{method:'POST',session:outsider,body:guide.nativeTemplate})).data;
   const course=newCourse('Ранее импортированный курс'),block=newBlock('dialogue-trainer');
   block.trainerSource={id:foreign.course.id,revision:1};course.chapters[0].blocks=[block];
   const created=(await api('/courses',{method:'POST',body:{course}})).data;
   const original=created.course.chapters[0].blocks[0];
   const path='/courses/'+created.course.id+'/dialogues/'+original.id;
   await api('/courses/'+created.course.id+'/members',{method:'POST',body:{email:'author@example.test',role:'editor'}});
   await api('/courses/'+created.course.id+'/members',{method:'POST',body:{email:'viewer@example.test',role:'viewer'}});
   const add=(revision,session)=>api(path,{method:'POST',session,body:{revision}});
   assert.equal((await add(created.revision,viewer)).status,403);
   assert.equal((await add(created.revision+1,author)).status,409);
   const result=await add(created.revision,author);
   assert.equal(result.status,201,JSON.stringify(result.data));assert.notEqual(result.data.id,foreign.course.id);
   const repeat=await add(created.revision,author);
   assert.equal(repeat.status,200);assert.deepEqual(repeat.data,{id:result.data.id,created:false});
   assert.equal((await api('/courses/'+result.data.id,{session:author})).data.canEdit,true);
   assert.equal((await api('/courses/'+result.data.id,{session:viewer})).status,404);
   const updated=(await api('/courses/'+created.course.id)).data;
   assert.equal(updated.revision,created.revision+1);
   assert.deepEqual(updated.course.chapters[0].blocks[0].trainerSource,{id:result.data.id,revision:1});
  });
 }finally{await new Promise(r=>app.server.close(r));rmSync(dir,{recursive:true,force:true});}
});
