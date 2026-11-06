import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {trainerStockCatalog,importTrainerStock} from '../public/trainer-stock.js';
import {newTrainer,trainerCard} from '../public/trainer-model.js';
import {newCourse,newBlock,validateCourse,copyCourseDocument} from '../public/core.js';
import {createApp} from './helpers/mysql.mjs';
import {unzipSync,strFromU8} from '../public/vendor/fflate.js';
const fileFor=src=>new URL('../public'+src,import.meta.url);
test('stock catalog contains all 76 original WebP files, Russian names, checksums and neutral defaults',()=>{
 assert.equal(trainerStockCatalog.locations.length,4);assert.equal(trainerStockCatalog.characters.length,12);const sources=[];
 for(const p of trainerStockCatalog.characters){assert.match(p.name,/[А-Яа-я]/);assert.equal(p.emotions.length,6);assert.equal(p.emotions[0].name,'Нейтральная');sources.push(...p.emotions);}
 sources.push(...trainerStockCatalog.locations);assert.equal(sources.length,76);
 for(const image of sources){assert.match(image.src,/^\/trainer-stock\/[a-f0-9]{24}\.webp$/);const data=readFileSync(fileFor(image.src));assert.equal(data.length,image.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),image.sha256);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');}
});
test('stock selection makes independent editable characters; poses are individual and legacy neutral labels remain valid',async()=>{
 const c=newTrainer(),stock=trainerStockCatalog.characters[0],fetcher=async src=>new Response(readFileSync(fileFor(src))),uploads=[],upload=async file=>{uploads.push(file);return 'asset:'+crypto.randomUUID();};
 const p=await importTrainerStock(c,'character',stock.id,{upload,fetcher});assert.equal(p.emotions.length,6);assert.equal(p.emotions[0].name,'Нейтральная');assert.equal(uploads.length,6);p.emotions[1].name='Моя поза';p.emotions.push({id:crypto.randomUUID(),name:'Задумалась',src:''});assert.notEqual(stock.emotions[1].name,'Моя поза');assert.equal(stock.emotions.length,6);
 const other=await importTrainerStock(c,'character',stock.id,{upload,fetcher});assert.notEqual(other.id,p.id);assert.notEqual(other.emotions[0].id,p.emotions[0].id);assert.equal(other.emotions.length,6);
 const doc=newCourse();doc.chapters[0].blocks=[newBlock('dialogue-trainer')];doc.chapters[0].blocks[0].content=c;for(const person of c.characters)for(const e of person.emotions)if(e.src)doc.assets.push({id:e.src.slice(6),name:'image.webp',mime:'image/webp'});assert.deepEqual(validateCourse(doc),[]);p.emotions[0].name='Нейтральный';assert.deepEqual(validateCourse(doc),[]);assert.deepEqual(validateCourse(copyCourseDocument(doc).course),[]);
});
test('missing, corrupt and oversized stock abort before a character is added',async()=>{
 const c=newTrainer(),p=trainerStockCatalog.characters[0];let uploads=0;const upload=async()=>{uploads++;return 'asset:'+crypto.randomUUID();};
 await assert.rejects(importTrainerStock(c,'character','unknown',{upload}),/не найден/);
 await assert.rejects(importTrainerStock(c,'character',p.id,{upload,fetcher:async()=>new Response('',{status:404})}),/загрузить/);
 await assert.rejects(importTrainerStock(c,'character',p.id,{upload,maxImageBytes:1}),/лимит/);
 const damaged=Buffer.from(readFileSync(fileFor(p.emotions[0].src)));damaged[100]^=1;await assert.rejects(importTrainerStock(c,'character',p.id,{upload,fetcher:async()=>new Response(damaged)}),/сумма/);assert.equal(c.characters.length,0);assert.equal(uploads,0);
});
test('stock uses authenticated disk assets and exports only selected files with custom poses',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'trainer-stock-')),app=await createApp({dbFile:dir+'/studio.sqlite',setupToken:'stock-test-setup-token-2026',secure:false});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+app.server.address().port;let cookie='',csrf='';
 async function api(path,{method='GET',body,raw,headers={}}={}){const r=await fetch(origin+'/api'+path,{method,headers:{Origin:origin,Cookie:cookie,'X-CSRF-Token':csrf,...(body?{'Content-Type':'application/json'}:{}),...headers},body:raw??(body?JSON.stringify(body):undefined)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const data=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());if(data.csrf)csrf=data.csrf;return {status:r.status,data};}
 try{
 const stock=trainerStockCatalog.characters.find(p=>p.name==='Алина'),location=trainerStockCatalog.locations.find(p=>p.name==='Центральный офис');const head=await fetch(origin+stock.emotions[0].src,{method:'HEAD'});assert.equal(head.status,200);assert.equal(head.headers.get('content-type'),'image/webp');assert.equal(Number(head.headers.get('content-length')),stock.emotions[0].bytes);assert.equal((await fetch(origin+'/trainer-stock/not-an-image.webp')).status,404);
 assert.equal((await api('/setup',{method:'POST',body:{setupToken:'stock-test-setup-token-2026',name:'Test',email:'stock@example.test',password:'stock-test-long-password'}})).status,201);
 const initial=newCourse('Знакомство в центральном офисе');initial.kind='dialogue-trainer';initial.chapters[0].blocks=[newBlock('dialogue-trainer')];const record=(await api('/courses',{method:'POST',body:{course:initial}})).data,doc=record.course,c=doc.chapters[0].blocks[0].content;
 const upload=async file=>{const r=await api('/courses/'+doc.id+'/assets',{method:'POST',raw:Buffer.from(await file.arrayBuffer()),headers:{'Content-Type':file.type,'X-File-Name':encodeURIComponent(file.name)}});assert.ok([200,201].includes(r.status),JSON.stringify(r.data));if(!doc.assets.some(a=>a.id===r.data.id))doc.assets.push({id:r.data.id,name:r.data.name,mime:r.data.mime});return 'asset:'+r.data.id;};
 const p=await importTrainerStock(c,'character',stock.id,{upload,fetcher:src=>fetch(origin+src)}),bg=await importTrainerStock(c,'location',location.id,{upload,fetcher:src=>fetch(origin+src)});assert.equal(p.emotions[0].name,'Нейтральная');
 const start=c.cards[0],end=c.cards[1],choice=trainerCard('choice'),positive=trainerCard('speech',end.id);c.title=doc.title;start.title='Первый день';start.body='Здравствуйте! Я Алина. Добро пожаловать в наш центральный офис. Готовы познакомиться с командой?';start.next=choice.id;choice.title='Ваш ответ';choice.body='Как начнём знакомство?';choice.next='';choice.answers=[{id:crypto.randomUUID(),text:'Да! Расскажите, с чего лучше начать.',points:5,next:positive.id},{id:crypto.randomUUID(),text:'Хочу ещё раз услышать приветствие.',points:0,next:start.id}];positive.body='Отлично! Давайте начнём с небольшой экскурсии. Я покажу вам рабочие места и переговорную.';positive.title='Начинаем знакомство';c.cards=[start,choice,positive,end];c.passScore=5;for(const [i,n]of c.cards.entries()){n.backgroundId=bg.id;n.characterId=p.id;n.emotionId='';n.x=40+i%3*320;n.y=40+Math.floor(i/3)*230;}positive.emotionId=p.emotions.find(e=>e.name==='Улыбающаяся').id;
 const saved=await api('/courses/'+doc.id,{method:'PUT',body:{course:doc,revision:record.revision}});assert.equal(saved.status,200,JSON.stringify(saved.data));assert.equal(doc.assets.length,7);
 for(const format of ['html','scorm2004']){const link=await api('/courses/'+doc.id+'/package-link',{method:'POST',body:{format,revision:saved.data.revision}});assert.equal(link.status,201,JSON.stringify(link.data));const zip=await api(link.data.path.slice(4));assert.equal(zip.status,200);const files=unzipSync(zip.data);assert.equal(Object.keys(files).filter(k=>k.startsWith('assets/')).length,7);assert.equal(Object.keys(files).some(k=>k.includes('trainer-stock')),false);const exported=JSON.parse(strFromU8(files['course-data.js']).slice('window.COURSE_STUDIO_PACKAGE='.length,-1));assert.match(exported.course.chapters[0].blocks[0].content.characters[0].emotions[0].src,/^assets\//);
 if(process.env.STOCK_REVIEW_DIR){mkdirSync(process.env.STOCK_REVIEW_DIR,{recursive:true});writeFileSync(process.env.STOCK_REVIEW_DIR+'/stock-'+format+'.zip',zip.data);if(format==='html'){const folder=process.env.STOCK_REVIEW_DIR+'/stock-html';for(const [name,data]of Object.entries(files)){const path=folder+'/'+name;mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true});writeFileSync(path,data);}}}}
 p.emotions[1].name='Моя новая подпись';p.emotions.push({id:crypto.randomUUID(),name:'Задумалась',src:p.emotions[0].src});assert.equal((await api('/courses/'+doc.id,{method:'PUT',body:{course:doc,revision:saved.data.revision}})).status,200);const restored=(await api('/courses/'+doc.id)).data.course.chapters[0].blocks[0].content;assert.equal(restored.characters[0].emotions.length,7);assert.equal(restored.characters[0].emotions[1].name,'Моя новая подпись');assert.equal(stock.emotions.length,6);
 }finally{await new Promise(r=>app.server.close(r));rmSync(dir,{recursive:true,force:true});}
});
