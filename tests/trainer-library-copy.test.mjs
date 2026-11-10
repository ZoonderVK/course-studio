import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createApp} from './helpers/mysql.mjs';
import {newCourse,newBlock,validateCourse} from '../public/core.js';
import {newSimulationSlide,newSimulationElement} from '../public/simulation-model.js';

test('dialogue and simulation library copies retain media, get independent identities and remain independent when edited',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'library-copy-')),app=await createApp({dbFile:join(dir,'studio.sqlite'),setupToken:'library-copy-test-setup-token',secure:false});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+app.server.address().port;let cookie='',csrf='';
 async function call(path,{method='GET',body,raw,headers={}}={}){const r=await fetch(origin+'/api'+path,{method,headers:{Origin:origin,Cookie:cookie,'X-CSRF-Token':csrf,...(body?{'Content-Type':'application/json'}:{}),...headers},body:raw??(body?JSON.stringify(body):undefined)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const data=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());if(data.csrf)csrf=data.csrf;return {status:r.status,data};}
 try{
  assert.equal((await call('/setup',{method:'POST',body:{setupToken:'library-copy-test-setup-token',name:'Автор',email:'author@example.org',password:'library-copy-test-password'}})).status,201);
  for(const kind of ['dialogue-trainer','software-simulation']){
   const doc=newCourse('Теория '+kind);doc.kind=kind;const b=newBlock(kind);b.content.title=doc.title;doc.chapters[0].blocks=[b];let source=(await call('/courses',{method:'POST',body:{course:doc}})).data;
   const image=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#eee"/></svg>'),asset=(await call('/courses/'+source.course.id+'/assets',{method:'POST',raw:image,headers:{'Content-Type':'image/svg+xml','X-File-Name':'screen.svg'}})).data;source.course.assets=[{id:asset.id,name:asset.name,mime:asset.mime}];const c=source.course.chapters[0].blocks[0].content;
   if(kind==='software-simulation'){c.slides[0].src='asset:'+asset.id;const next=newSimulationSlide();c.slides.push(next);const spot=newSimulationElement('spotlight',c.slides[0]);spot.clickable=true;spot.action={type:'slide',slideId:next.id,text:''};c.slides[0].elements=[spot];}else{const bg={id:crypto.randomUUID(),name:'Скриншот',src:'asset:'+asset.id};c.backgrounds=[bg];c.cards[0].backgroundId=bg.id;}
   assert.deepEqual(validateCourse(source.course),[]);assert.equal((await call('/courses/'+source.course.id,{method:'PUT',body:{course:source.course,revision:source.revision}})).status,200);source=(await call('/courses/'+source.course.id)).data;
   const copied=await call('/courses/'+source.course.id+'/copy',{method:'POST',body:{}});assert.equal(copied.status,201);const copy=copied.data,cc=copy.course.chapters[0].blocks[0].content;assert.equal(copy.course.kind,kind);assert.equal(copy.course.title,source.course.title+' (копия)');assert.equal(cc.title,copy.course.title);assert.notEqual(copy.course.id,source.course.id);assert.notEqual(copy.course.assets[0].id,asset.id);assert.deepEqual((await call('/assets/'+copy.course.assets[0].id)).data,image);assert.deepEqual(validateCourse(copy.course),[]);
   if(kind==='software-simulation'){assert.notEqual(cc.slides[0].id,c.slides[0].id);assert.equal(cc.slides[0].elements[0].action.slideId,cc.slides[1].id);assert.equal(cc.slides[0].src,'asset:'+copy.course.assets[0].id);cc.mode='practice';cc.passScore=1;}else{assert.notEqual(cc.startId,c.startId);assert.equal(cc.cards[0].next,cc.cards[1].id);assert.equal(cc.cards[0].backgroundId,cc.backgrounds[0].id);cc.cards[0].body='Практическое задание';}
   assert.equal((await call('/courses/'+copy.course.id,{method:'PUT',body:{course:copy.course,revision:copy.revision}})).status,200);assert.deepEqual((await call('/courses/'+source.course.id)).data,source,'editing a copy does not touch the source');
  }
  assert.equal((await call('/users',{method:'POST',body:{name:'Читатель',email:'viewer@example.org',password:'viewer-library-copy-password',role:'author'}})).status,201);const user=(await app.db.get('SELECT id FROM users WHERE email=?','viewer@example.org')).id,source=(await call('/courses')).data.find(r=>r.kind==='software-simulation');await call('/courses/'+source.id+'/members',{method:'POST',body:{email:'viewer@example.org',role:'viewer'}});await call('/login',{method:'POST',body:{email:'viewer@example.org',password:'viewer-library-copy-password'}});assert.equal((await call('/courses/'+source.id+'/copy',{method:'POST',body:{}})).status,403);assert.ok(user);
 }finally{await new Promise(r=>app.server.close(r));await rm(dir,{recursive:true,force:true});}
});
