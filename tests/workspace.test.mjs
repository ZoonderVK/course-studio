import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openWorkspaceStore} from '../src/server/workspace-store.js';
import {openStore} from '../src/server/store.js';
import {newCourse,newBlock} from '../public/core.js';
import {fileDigest} from '../src/server/database-transfer.js';
import {runMigrations} from '../src/server/migrations.js';
import {createApp} from '../src/server/app.js';
import {loadConfig} from '../src/server/config.js';
import {createBackup} from '../scripts/backup.mjs';
import {restoreBackup} from '../scripts/restore.mjs';
import {unzipSync} from '../public/vendor/fflate.js';

const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function launch(folder,local){
 const child=spawn(process.execPath,['scripts/desktop.mjs','--workspace',folder],{cwd:new URL('..',import.meta.url),env:{...process.env,NO_BROWSER:'true',COURSE_STUDIO_LOCAL_HOME:local},stdio:['pipe','pipe','pipe']});let log='';
 const url=await new Promise((yes,no)=>{const timer=setTimeout(()=>{child.kill();no(Error('Startup timeout: '+log));},20000);child.stdout.on('data',b=>{log+=b;const match=log.match(/COURSE_STUDIO_READY (http:\/\/127\.0\.0\.1:\d+)/);if(match){clearTimeout(timer);yes(match[1]);}});child.stderr.on('data',b=>log+=b);child.once('exit',code=>{clearTimeout(timer);if(code)no(Error(log));});});
 let csrf='';return {child,url,async call(path,{method='GET',body,raw,headers={}}={}){const r=await fetch(url+'/api'+path,{method,headers:{Origin:url,'X-CSRF-Token':csrf,...(body?{'Content-Type':'application/json'}:{}),...headers},body:raw??(body?JSON.stringify(body):undefined)}),data=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());if(data.csrf)csrf=data.csrf;return {status:r.status,data,headers:r.headers};},async stop({closePipe=false}={}){if(child.exitCode!==null)return;const done=new Promise((yes,no)=>child.once('exit',code=>code?no(Error(log)):yes()));if(closePipe)child.stdin.end();else child.stdin.write('shutdown\n');await done;}};
}

test('independent desktop processes share sources without accounts, preserve media, export and reject lost updates',async()=>{
 const root=await mkdtemp(join(tmpdir(),'Studio общая папка ')),folder=join(process.env.TEST_SHARED_ROOT||root,'Отдел Обучения','Отдел СДО','CourseStudio-'+randomUUID());await mkdir(folder,{recursive:true});let a,b,c;
 try{
  if(process.platform==='win32'&&process.env.TEST_SHARED_ROOT)await assert.rejects(()=>openStore(loadConfig({DB_ENGINE:'sqlite',DB_FILE:join(folder,'forbidden.sqlite')})),/SQLite нельзя.*сетевом/);
  a=await launch(folder,join(root,'PC-A'));b=await launch(folder,join(root,'PC-B'));
  for(const [app,name]of [[a,'Анна'],[b,'Борис']]){const s=await app.call('/session');assert.equal(s.data.offline,true);assert.equal(s.data.needsSetup,false);assert.equal(s.data.needsAuthorName,true);assert.equal((await app.call('/courses')).status,428);assert.equal((await app.call('/author-name',{method:'PUT',body:{name}})).status,200);assert.equal((await app.call('/users')).status,404);assert.equal((await app.call('/login',{method:'POST',body:{}})).status,404);assert.equal((await app.call('/password',{method:'POST',body:{}})).status,404);}
  await a.call('/course-tags',{method:'POST',body:{name:'Общий тег'}});assert.ok((await b.call('/course-tags')).data.includes('Общий тег'));const tags=(await b.call('/course-tags/manage')).data,tag=tags.find(t=>t.name==='Общий тег');assert.equal((await b.call('/course-tags',{method:'PATCH',body:{name:tag.name,nextName:'Переименован',version:tag.version}})).status,200);assert.ok((await a.call('/course-tags')).data.includes('Переименован'));
  const first=await a.call('/courses',{method:'POST',body:{course:newCourse('Общий курс 😃')}});assert.equal(first.status,201,JSON.stringify(first.data));const doc=first.data.course,id=doc.id;
  assert.equal((await b.call('/courses')).data[0].id,id);
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aLLsAAAAASUVORK5CYII=','base64'),asset=(await a.call('/courses/'+id+'/assets',{method:'POST',raw:png,headers:{'Content-Type':'image/png','X-File-Name':encodeURIComponent('Фото.png')}})).data;
  assert.deepEqual((await b.call('/assets/'+asset.id)).data,png);
  const image=newBlock('image');image.content.src='asset:'+asset.id;doc.assets=[{id:asset.id,name:asset.name,mime:asset.mime}];doc.chapters[0].blocks.push(image);
  const stale=structuredClone(doc);stale.title='Правки Бориса';doc.title='Правки Анны';
  const saves=await Promise.all([a.call('/courses/'+id,{method:'PUT',body:{course:doc,revision:1}}),b.call('/courses/'+id,{method:'PUT',body:{course:stale,revision:1}})]);assert.deepEqual(saves.map(r=>r.status).sort(),[200,409]);
  const stored=(await b.call('/courses/'+id)).data;assert.equal(stored.revision,2);assert.ok(['Правки Анны','Правки Бориса'].includes(stored.course.title));
  assert.equal((await b.call('/courses/'+id,{method:'PUT',body:{course:stale,revision:2},headers:{Origin:'https://evil.example'}})).status,403);
  const ticket=(await b.call('/courses/'+id+'/export-link',{method:'POST',body:{format:'source-zip'}})).data,archive=await b.call(ticket.path.slice(4));assert.equal(archive.status,200);const zip=unzipSync(archive.data);assert.deepEqual(Buffer.from(zip['media/'+asset.id+'.png']),png);
  for(const format of ['html','scorm2004','scorm12']){const t=await b.call('/courses/'+id+'/package-link',{method:'POST',body:{format,revision:2}});assert.equal(t.status,201,JSON.stringify(t.data));const out=await b.call(t.data.path.slice(4));assert.equal(out.status,200);assert.ok(Object.keys(unzipSync(out.data)).length>2);}
  await a.stop({closePipe:true});a=null;await b.stop();b=null;
  // No other workstation is left running; C rebuilds its disposable local index.
  c=await launch(folder,join(root,'PC-C'));await c.call('/session');await c.call('/author-name',{method:'PUT',body:{name:'Вера'}});const restored=(await c.call('/courses/'+id)).data;assert.equal(restored.revision,2);assert.equal(restored.course.id,id);assert.deepEqual((await c.call('/assets/'+asset.id)).data,png);
  const trainer=newCourse('Общий тренажёр');trainer.kind='dialogue-trainer';trainer.chapters[0].blocks=[newBlock('dialogue-trainer')];const added=await c.call('/courses',{method:'POST',body:{course:trainer}});assert.equal(added.status,201);assert.equal((await c.call('/courses')).data.filter(r=>r.kind==='dialogue-trainer').length,1);
  b=await launch(folder,join(root,'PC-B'));await b.call('/session');
  const simulation=newCourse('Общая симуляция');simulation.kind='software-simulation';simulation.chapters[0].blocks=[newBlock('software-simulation')];let sim=(await c.call('/courses',{method:'POST',body:{course:simulation}})).data;
  const screen=(await c.call('/courses/'+sim.course.id+'/assets',{method:'POST',raw:png,headers:{'Content-Type':'image/png','X-File-Name':'screen.png'}})).data;sim.course.assets=[{id:screen.id,name:screen.name,mime:screen.mime}];sim.course.chapters[0].blocks[0].content.slides[0].src='asset:'+screen.id;assert.equal((await c.call('/courses/'+sim.course.id,{method:'PUT',body:{course:sim.course,revision:sim.revision}})).status,200);sim=(await b.call('/courses/'+sim.course.id)).data;
  const target=(await b.call('/courses/'+id)).data;assert.equal((await b.call('/simulations/'+sim.course.id+'/copy',{method:'POST',body:{sourceRevision:sim.revision,targetCourseId:id,targetRevision:target.revision,chapterId:target.course.chapters[0].id}})).status,201);const linked=(await c.call('/courses/'+id)).data,copy=linked.course.chapters[0].blocks.at(-1);assert.equal(copy.type,'software-simulation');assert.deepEqual((await c.call('/assets/'+copy.content.slides[0].src.slice(6))).data,png);
  const simStale=structuredClone(sim);sim.course.chapters[0].blocks[0].content.intro='Изменено на другом ПК';assert.equal((await c.call('/courses/'+sim.course.id,{method:'PUT',body:{course:sim.course,revision:sim.revision}})).status,200);assert.equal((await b.call('/courses/'+id)).data.course.chapters[0].blocks.at(-1).content.intro,'Изменено на другом ПК');assert.equal((await b.call('/courses/'+sim.course.id,{method:'PUT',body:{course:simStale.course,revision:simStale.revision}})).status,409);await b.stop();b=null;
  const sources=await readdir(join(folder,'courses',id));assert.ok(sources.length>=2);const docs=await Promise.all(sources.map(f=>readFile(join(folder,'courses',id,f),'utf8').then(JSON.parse)));assert.ok(docs.some(d=>JSON.stringify(d)===JSON.stringify(stored.course)));
  assert.ok(!await readdir(folder).then(files=>files.some(f=>f.endsWith('.sqlite'))));
 }finally{await a?.stop();await b?.stop();await c?.stop();await rm(folder,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}
});

test('workspace reopens saved courses with Unicode line and paragraph separators',async()=>{
 const root=await mkdtemp(join(tmpdir(),'workspace-jsonl-'));
 const config={workspaceDir:join(root,'source'),tempDir:join(root,'local')};
 const author=randomUUID(),course=newCourse('Проверка журнала'),at=new Date().toISOString();
 course.description='Первая строка\u2028Вторая строка\u2029Следующий абзац';
 course.chapters[0].blocks=Array.from({length:8},()=>{
  const block=newBlock('text');
  block.content.body='Ж'.repeat(5000)+course.description;
  return block;
 });
 const document=JSON.stringify(course);
 let db;
 try{
  db=await openWorkspaceStore(config);
  await db.transaction(async()=>{
   await db.run('INSERT INTO users VALUES(?,?,?,?,?,?)',author,'test@example.org','Автор','unused','admin',at);
   await db.run('INSERT INTO courses VALUES(?,?,?,?,?)',course.id,author,1,document,at);
   await db.run('INSERT INTO revisions VALUES(?,?,?,?,?)',course.id,1,document,author,at);
  });
  const headPath=join(config.workspaceDir,'.course-studio','HEAD.json');
  const head=await readFile(headPath,'utf8');
  await db.close();
  db=await openWorkspaceStore(config);
  assert.equal((await db.get('SELECT document FROM courses WHERE id=?',course.id)).document,document);
  assert.equal((await db.get('SELECT document FROM revisions WHERE course_id=?',course.id)).document,document);
  assert.equal(await readFile(headPath,'utf8'),head);
 }finally{await db?.close();await rm(root,{recursive:true,force:true});}
});

test('file commits are atomic, rollback together, ignore orphans, and never steal a stale network lock',async()=>{
 const root=await mkdtemp(join(tmpdir(),'workspace-atomic-')),c={workspaceDir:join(root,'share'),tempDir:join(root,'local'),workspaceLockTimeout:60};let a,b;
 try{a=await openWorkspaceStore(c);b=await openWorkspaceStore(c);
  await assert.rejects(()=>a.transaction(async()=>{await a.run('INSERT INTO settings VALUES(?,?)','rollback','bad');await pause(10);throw Error('rollback');}),/rollback/);assert.equal(await b.get('SELECT * FROM settings WHERE `key`=?','rollback'),undefined);
  await a.transaction(async()=>{await a.run('INSERT INTO settings VALUES(?,?)','one','1');const read=b.get('SELECT count(*) AS n FROM settings');assert.equal((await read).n,0);await a.run('INSERT INTO settings VALUES(?,?)','two','2');});assert.equal((await b.get('SELECT count(*) AS n FROM settings')).n,2);
  const meta=join(c.workspaceDir,'.course-studio');await writeFile(join(meta,'commits',randomUUID()+'.jsonl'),'incomplete orphan');assert.equal((await b.get('SELECT count(*) AS n FROM settings')).n,2);
  await mkdir(join(meta,'write.lock'));await writeFile(join(meta,'write.lock','owner.json'),JSON.stringify({computer:'OFFLINE-PC',id:randomUUID()}));
  await assert.rejects(()=>b.run('INSERT INTO settings VALUES(?,?)','blocked','bad'),e=>e.status===423);assert.equal((await a.get('SELECT count(*) AS n FROM settings')).n,2);await rm(join(meta,'write.lock'),{recursive:true});
  const h=JSON.parse(await readFile(join(meta,'HEAD.json'),'utf8'));await writeFile(join(meta,'commits',h.id+'.jsonl'),'corrupt');await b.close();b=null;await assert.rejects(()=>openWorkspaceStore({...c,tempDir:join(root,'another')}),/Неполная запись/);
 }finally{await a?.close();await b?.close();await rm(root,{recursive:true,force:true});}
});

test('old SQLite imports exact course IDs, nested JSON, revisions and BLOB media without modifying the source',async()=>{
 const root=await mkdtemp(join(tmpdir(),'workspace-legacy-'));let app;
 try{const source=join(root,'share','data','studio.sqlite');await mkdir(join(root,'share','data'),{recursive:true});const raw=new DatabaseSync(source);runMigrations(raw);const user=randomUUID(),asset=randomUUID(),doc=newCourse('Старый курс'),accordion=newBlock('accordion'),at=new Date().toISOString(),png=Buffer.from('89504e470d0a1a0a','hex');doc.description='Первая строка\u2028Вторая строка\u2029Следующий абзац';accordion.content.items[0].parts=[{kind:'image',src:'asset:'+asset,alt:'Фото',caption:''}];doc.chapters[0].blocks=[accordion];doc.assets=[{id:asset,name:'Old.png',mime:'image/png'}];raw.prepare('INSERT INTO users VALUES(?,?,?,?,?,?)').run(user,'old@example.org','Автор','old-hash','admin',at);raw.prepare('INSERT INTO courses VALUES(?,?,?,?,?)').run(doc.id,user,12,JSON.stringify(doc),at);raw.prepare('INSERT INTO revisions VALUES(?,?,?,?,?)').run(doc.id,12,JSON.stringify(doc),user,at);raw.prepare('INSERT INTO legacy_assets VALUES(?,?,?,?,?)').run(asset,doc.id,'Old.png','image/png',png);raw.close();const before=await fileDigest(source),c=loadConfig({DB_ENGINE:'sqlite',STUDIO_MODE:'desktop',WORKSPACE_DIR:join(root,'share'),DB_FILE:join(root,'local','studio.sqlite'),MEDIA_DIR:join(root,'share','media'),TEMP_DIR:join(root,'local','tmp'),BACKUP_DIR:join(root,'backup')});c.authorProfile={id:randomUUID(),name:'Новый автор'};c.legacyConfig={dbEngine:'sqlite',dbFile:source,mediaDir:join(root,'share','data','media')};app=await createApp({config:c});
  const row=await app.db.get('SELECT * FROM courses WHERE id=?',doc.id);assert.equal(row.revision,12);assert.equal(row.document,JSON.stringify(doc));assert.equal((await app.db.get('SELECT document FROM revisions WHERE course_id=?',doc.id)).document,JSON.stringify(doc));const a=await app.db.get('SELECT * FROM assets WHERE id=?',asset);assert.deepEqual(await readFile(join(c.mediaDir,a.storage_key)),png);assert.deepEqual(await fileDigest(source),before);assert.equal((await app.db.get('SELECT password_hash FROM users WHERE id=?',user)).password_hash,'!offline-no-password');const backup=await createBackup(c,{db:app.db});assert.equal(JSON.parse(await readFile(join(backup,'backup.json'),'utf8')).backend,'sqlite');const target=join(root,'restored'),rc=loadConfig({DB_ENGINE:'sqlite',STUDIO_MODE:'desktop',DB_FILE:join(target,'studio.sqlite')});await restoreBackup(backup,target,{config:rc});await assert.rejects(()=>restoreBackup(backup,join(root,'server-restore'),{config:loadConfig({DB_ENGINE:'sqlite',DB_FILE:join(root,'server-restore','studio.sqlite')})}),/without passwords/);const recovered=new DatabaseSync(rc.dbFile,{readOnly:true});try{assert.equal(recovered.prepare('SELECT document FROM courses WHERE id=?').get(doc.id).document,JSON.stringify(doc));assert.equal(recovered.prepare('SELECT revision FROM courses WHERE id=?').get(doc.id).revision,12);}finally{recovered.close();}
 }finally{if(app){await new Promise(r=>app.server.close(r));await app.closed();}await rm(root,{recursive:true,force:true});}
});

test('missing HEAD never turns an existing or incompletely restored workspace into an empty writable library',async()=>{
 const root=await mkdtemp(join(tmpdir(),'workspace-head-')),c={workspaceDir:join(root,'share'),tempDir:join(root,'local')};let db;
 try{db=await openWorkspaceStore(c);await db.run('INSERT INTO settings VALUES(?,?)','must-survive','original');const meta=join(c.workspaceDir,'.course-studio'),head=await readFile(join(meta,'HEAD.json'),'utf8'),commits=await readdir(join(meta,'commits'));await db.close();db=null;await rm(join(meta,'HEAD.json'));await assert.rejects(()=>openWorkspaceStore(c),/Не найден HEAD/);assert.deepEqual(await readdir(join(meta,'commits')),commits);await writeFile(join(meta,'HEAD.json'),head);db=await openWorkspaceStore(c);assert.equal((await db.get('SELECT value FROM settings WHERE `key`=?','must-survive')).value,'original');await db.close();db=null;
  const partial={workspaceDir:join(root,'partial'),tempDir:c.tempDir};await mkdir(join(partial.workspaceDir,'courses',randomUUID()),{recursive:true});await assert.rejects(()=>openWorkspaceStore(partial),/Не найден HEAD/);
 }finally{await db?.close();await rm(root,{recursive:true,force:true});}
});
