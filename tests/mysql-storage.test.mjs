import {test as nodeTest} from 'node:test';
const test=(name,fn)=>nodeTest(name,{skip:!process.env.TEST_MYSQL_URL},fn);
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,mkdir,rm,readFile,writeFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {testConfig} from './helpers/mysql.mjs';
import {runMigrations} from '../src/server/migrations.js';
import {openStore,saveCourse} from '../src/server/store.js';
import {createApp} from '../src/server/app.js';
import {runMysqlMigrations} from '../src/server/mysql-schema.js';
import {acquireLock} from '../src/server/process-lock.js';
import {createMediaStore} from '../src/server/media-store.js';
import {passwordHash,hash} from '../src/server/security.js';
import {migrateSqlite} from '../scripts/migrate-mysql.mjs';
import {createBackup} from '../scripts/backup.mjs';
import {restoreBackup} from '../scripts/restore.mjs';
import {newCourse,newBlock,validateCourse} from '../public/core.js';
import {tableDigests,sqliteDigests,sameDigests,fileDigest,transferTables} from '../src/server/database-transfer.js';
const setup='migration-setup-token-with-enough-entropy';
async function fixture(dir,{blob=false}={}){
 const dbFile=join(dir,'legacy/studio.sqlite'),mediaDir=join(dir,'legacy/media');await mkdir(join(dir,'legacy'),{recursive:true});const db=new DatabaseSync(dbFile);runMigrations(db);
 const user={id:randomUUID(),email:'author@example.org',name:'Автор 😃 «Курс»',password_hash:passwordHash('long-legacy-password'),role:'admin',created_at:'2026-01-02T03:04:05.000Z'},viewer={...user,id:randomUUID(),email:'viewer@example.org',name:'Наблюдатель',role:'author'};
 for(const u of [user,viewer])db.prepare('INSERT INTO users VALUES(?,?,?,?,?,?)').run(...Object.values(u));
 const token='a'.repeat(64),csrf='b'.repeat(64);db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(token),user.id,Date.now()+86400000,csrf);
 const course=newCourse('Курс: русский, English, 😃, кавычки \' " и \\'),trainer=newCourse('Диалог'),archived=newCourse('Архив');course.tags=['Тег 😃','Редактирование'];course.description='Длинный текст\nВторая строка';
 trainer.kind='dialogue-trainer';trainer.chapters[0].blocks=[newBlock('dialogue-trainer')];
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aLLsAAAAASUVORK5CYII=','base64'),disk=createMediaStore(null,{mediaDir,tempDir:join(dir,'tmp')}),bytes=disk.putBuffer(png),asset={id:randomUUID(),name:'Картинка 😃.png',mime:'image/png'};
 course.assets=[asset];const image=newBlock('image');Object.assign(image.content,{src:'asset:'+asset.id,layout:'right',verticalAlign:'center',body:'Сохранить все связи'});course.chapters[0].blocks=[image,newBlock('check-test')];
 for(const c of [course,trainer,archived]){db.prepare('INSERT INTO courses VALUES(?,?,?,?,?)').run(c.id,user.id,3,JSON.stringify(c),user.created_at);for(let rev=1;rev<=3;rev++)db.prepare('INSERT INTO revisions VALUES(?,?,?,?,?)').run(c.id,rev,JSON.stringify({...c,title:c.title+' / '+rev}),user.id,user.created_at);}
 db.prepare('INSERT INTO members VALUES(?,?,?)').run(course.id,viewer.id,'viewer');db.prepare('INSERT INTO assets VALUES(?,?,?,?,?,?,?)').run(asset.id,course.id,asset.name,asset.mime,bytes.storage_key,bytes.sha256,bytes.size);
 db.prepare('INSERT INTO theme_presets VALUES(?,?,?,?)').run(randomUUID(),user.id,'Тема 😃',JSON.stringify(course.theme));
 const shareToken='c'.repeat(64);for(const [key,value]of [['archive:'+archived.id,{courseId:archived.id,deletedAt:Date.now(),purgeAt:Date.now()+86400000,deletedBy:user.id,assetKeys:[]}],['course-share:'+course.id,{courseId:course.id,token:shareToken,hash:hash(shareToken)}],['course-tag:'+user.id+':test',{name:'Личный тег'}],['trainer-link:'+course.id+':example',{sourceId:trainer.id,targetId:course.id,blockId:'example',assets:{}}]])db.prepare('INSERT INTO settings VALUES(?,?)').run(key,JSON.stringify(value));
 if(blob){db.exec('DROP TABLE assets; ALTER TABLE legacy_assets RENAME TO assets; DELETE FROM migrations WHERE version=4;');db.prepare('INSERT INTO assets VALUES(?,?,?,?,?)').run(asset.id,course.id,asset.name,asset.mime,png);await rm(mediaDir,{recursive:true,force:true});}
 else db.exec('DROP TABLE legacy_assets');
 const digests=blob?null:sqliteDigests(db);db.close();return {dbFile,mediaDir,user,course,trainer,archived,token,csrf,shareToken,png,asset,bytes,digests};
}
async function call(app,path,{method='GET',body,session}={}){const origin='http://127.0.0.1:'+app.server.address().port;return fetch(origin+path,{method,headers:{Origin:origin,...(session?{Cookie:'cs_session='+session.token,'X-CSRF-Token':session.csrf}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});}
test('SQLite migration preserves exact rows, UUIDs, hashes, credentials, revisions, archive and public links; backup/restore preserves them again',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mysql-transfer-'));let db,app,restoredDb;
 try{const f=await fixture(dir),original=await fileDigest(f.dbFile),c=await testConfig({dbFile:f.dbFile,mediaDir:join(dir,'mysql-media'),tempDir:join(dir,'tmp-new'),backupDir:join(dir,'backups')}),result=await migrateSqlite(c,{sourceMedia:f.mediaDir});
  assert.deepEqual(await fileDigest(f.dbFile),original);assert.ok(result.tables.courses.count===3&&result.tables.revisions.count===9);assert.equal(JSON.parse(await readFile(join(result.backup,'migration.json'),'utf8')).verified,true);
  db=await openStore(c);const marker=await db.get('SELECT value FROM settings WHERE `key`=?','storage:sqlite-migration');assert.ok(marker);await db.run('DELETE FROM settings WHERE `key`=?','storage:sqlite-migration');assert.ok(sameDigests(f.digests,await tableDigests(db)));await db.run('INSERT INTO settings VALUES(?,?)','storage:sqlite-migration',marker.value);
  assert.deepEqual(await readFile(join(c.mediaDir,f.bytes.storage_key)),f.png);await db.close();db=null;
  app=await createApp({config:c,setupToken:setup});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  const session=await (await call(app,'/api/session',{session:f})).json();assert.equal(session.user.id,f.user.id);assert.equal(session.needsSetup,false);
  const read=await (await call(app,'/api/courses/'+f.course.id,{session:f})).json();assert.deepEqual(read.course,f.course);assert.equal(read.revision,3);
  const shared=await call(app,'/api/public/'+f.shareToken);assert.equal(shared.status,200);assert.equal((await shared.json()).course.id,f.course.id);
  const archive=await (await call(app,'/api/archive',{session:f})).json();assert.equal(archive[0].id,f.archived.id);
  const login=await call(app,'/api/login',{method:'POST',body:{email:f.user.email,password:'long-legacy-password'}});assert.equal(login.status,200);
  const source=await call(app,'/api/courses/'+f.course.id+'/export',{session:f});assert.equal(source.status,200);assert.equal((await source.json()).assets[0].base64,f.png.toString('base64'));
  const snapshot=await createBackup(c),expected=await tableDigests(app.db);const restored=await testConfig({dbFile:join(dir,'no-old.sqlite'),mediaDir:join(dir,'restored/media')});await restoreBackup(snapshot,join(dir,'restored'),{config:restored});
  restoredDb=await openStore(restored);assert.ok(sameDigests(expected,await tableDigests(restoredDb)));assert.deepEqual(await readFile(join(restored.mediaDir,f.bytes.storage_key)),f.png);
  await assert.rejects(()=>migrateSqlite(c,{sourceMedia:f.mediaDir}),/already using/);
  await new Promise(r=>app.server.close(r));await app.closed();app=null;
  await assert.rejects(()=>migrateSqlite(c,{sourceMedia:f.mediaDir}),/not empty/);
  await assert.rejects(()=>restoreBackup(snapshot,join(dir,'restored'),{config:restored}),/empty/);
 }finally{if(app){if(app.server.listening)await new Promise(r=>app.server.close(r));await app.closed();}await db?.close();await restoredDb?.close();await rm(dir,{recursive:true,force:true});}
});
test('failed migration rolls back every table; missing media, active SQLite, unknown schemas and occupied MySQL never erase source data',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mysql-failure-'));let db;
 try{const f=await fixture(dir),original=await fileDigest(f.dbFile),c=await testConfig({dbFile:f.dbFile,mediaDir:join(dir,'target-media'),tempDir:join(dir,'tmp'),backupDir:join(dir,'backups')});db=await openStore(c);
  const unlock=acquireLock(f.dbFile);await assert.rejects(()=>migrateSqlite(c,{sourceMedia:f.mediaDir,db}),/already open/);unlock();
  const run=db.run;db.run=async(sql,...args)=>{if(sql.startsWith('INSERT INTO `revisions`'))throw Error('Injected failure');return run(sql,...args);};
  await assert.rejects(()=>migrateSqlite(c,{sourceMedia:f.mediaDir,db}),/Injected failure/);db.run=run;
  for(const t of transferTables)assert.equal((await db.get('SELECT count(*) AS n FROM `'+t.name+'`')).n,0);
  await rm(join(f.mediaDir,f.bytes.storage_key));await assert.rejects(()=>migrateSqlite(c,{sourceMedia:f.mediaDir,db}),/ENOENT/);for(const t of transferTables)assert.equal((await db.get('SELECT count(*) AS n FROM `'+t.name+'`')).n,0);
  assert.deepEqual(await fileDigest(f.dbFile),original);
  const old=new DatabaseSync(f.dbFile);old.prepare('INSERT INTO migrations VALUES(?,?)').run(99,'future');old.close();await assert.rejects(()=>migrateSqlite(c,{sourceMedia:f.mediaDir,db}),/Unsupported SQLite version/);
 }finally{await db?.close();await rm(dir,{recursive:true,force:true});}
});
test('legacy SQLite BLOB assets reach the live unchanged MEDIA_DIR; original database and old backup remain restorable',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mysql-blobs-'));let db;
 try{const f=await fixture(dir,{blob:true}),original=await fileDigest(f.dbFile),c=await testConfig({dbFile:f.dbFile,mediaDir:f.mediaDir,tempDir:join(dir,'tmp'),backupDir:join(dir,'backups')}),out=await migrateSqlite(c,{sourceMedia:f.mediaDir});
  assert.deepEqual(await fileDigest(f.dbFile),original);assert.deepEqual(await readFile(join(c.mediaDir,f.bytes.storage_key)),f.png);db=await openStore(c);assert.equal((await db.get('SELECT storage_key FROM assets WHERE id=?',f.asset.id)).storage_key,f.bytes.storage_key);
  const restored=join(dir,'old-restored');await restoreBackup(out.backup,restored);assert.deepEqual(await readFile(join(restored,'media',f.bytes.storage_key)),f.png);
 }finally{await db?.close();await rm(dir,{recursive:true,force:true});}
});
test('MySQL refuses a second writer and newer schema, rolls back async mutations, and accepts only one concurrent revision',async()=>{
 const c=await testConfig(),db=await openStore(c);try{
  await assert.rejects(()=>openStore(c),/already using/);
  const user=randomUUID(),course=newCourse('Конкурентность 😃'),at=new Date().toISOString();await db.run('INSERT INTO users VALUES(?,?,?,?,?,?)',user,'race@example.org','Race',passwordHash('long-race-password'),'admin',at);await db.run('INSERT INTO courses VALUES(?,?,?,?,?)',course.id,user,1,JSON.stringify(course),at);
  await assert.rejects(()=>saveCourse(db,{id:course.id},course,1,user,async()=>{await db.run('INSERT INTO settings VALUES(?,?)','rollback','{}');throw Error('mutation failure');}),/mutation failure/);assert.equal((await db.get('SELECT revision FROM courses WHERE id=?',course.id)).revision,1);assert.equal(await db.get('SELECT 1 FROM settings WHERE `key`=?','rollback'),undefined);
  const results=await Promise.all(Array.from({length:8},()=>saveCourse(db,{id:course.id},course,1,user)));assert.equal(results.filter(Boolean).length,1);assert.equal((await db.get('SELECT count(*) AS n FROM revisions WHERE course_id=?',course.id)).n,1);
  await db.run('INSERT INTO mysql_migrations VALUES(?,?)',99,at);await assert.rejects(()=>runMysqlMigrations(db),/downgrade refused/);
 }finally{await db.close();}
});
test('startup protects unmigrated SQLite and a missing MySQL connection never creates an empty SQLite replacement',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mysql-guard-'));try{const f=await fixture(dir),original=await fileDigest(f.dbFile),c=await testConfig({dbFile:f.dbFile});await assert.rejects(()=>createApp({config:c}),/Existing SQLite database detected/);assert.deepEqual(await fileDigest(f.dbFile),original);
  await assert.rejects(()=>openStore({...c,mysql:{...c.mysql,port:1,connectTimeout:100}}),/MySQL operation failed/);assert.deepEqual(await fileDigest(f.dbFile),original);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('a valid UTF-8 course larger than a MySQL protocol packet migrates without truncation',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mysql-large-course-'));let db;
 try{const f=await fixture(dir),large=newCourse('Большой курс'),text='Я'.repeat(90000);large.chapters[0].blocks=Array.from({length:100},()=>{const b=newBlock('text');b.content.body=text;return b;});assert.deepEqual(validateCourse(large),[]);const document=JSON.stringify({...large,id:f.course.id});assert.ok(Buffer.byteLength(document)>16*1048576);
  const old=new DatabaseSync(f.dbFile);old.prepare('UPDATE courses SET document=? WHERE id=?').run(document,f.course.id);old.close();const original=await fileDigest(f.dbFile),c=await testConfig({dbFile:f.dbFile,mediaDir:join(dir,'new-media'),tempDir:join(dir,'tmp'),backupDir:join(dir,'backups')});await migrateSqlite(c,{sourceMedia:f.mediaDir});db=await openStore(c);assert.equal((await db.get('SELECT document FROM courses WHERE id=?',f.course.id)).document,document);assert.deepEqual(await fileDigest(f.dbFile),original);
 }finally{await db?.close();await rm(dir,{recursive:true,force:true});}
});

test('GC and MySQL backup refuse unmigrated SQLite; GC also protects an active legacy server after migration',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mysql-gc-guard-'));try{
  const f=await fixture(dir),original=await fileDigest(f.dbFile),c=await testConfig({dbFile:f.dbFile,mediaDir:f.mediaDir,tempDir:join(dir,'tmp'),backupDir:join(dir,'backups')}),orphan=join(c.mediaDir,'aa','a'.repeat(64));await mkdir(join(c.mediaDir,'aa'),{recursive:true});await writeFile(orphan,'keep until migration');
  const gc=()=>promisify(execFile)(process.execPath,[fileURLToPath(new URL('../scripts/storage-gc.mjs',import.meta.url)),'--apply'],{cwd:dir,env:{...process.env,MYSQL_MODE:'external',MYSQL_HOST:c.mysql.host,MYSQL_PORT:String(c.mysql.port),MYSQL_USER:c.mysql.user,MYSQL_PASSWORD:c.mysql.password,MYSQL_DATABASE:c.mysql.database,DB_FILE:c.dbFile,MEDIA_DIR:c.mediaDir,TEMP_DIR:c.tempDir,BACKUP_DIR:c.backupDir},timeout:20000});
  await assert.rejects(gc,e=>/Existing SQLite database detected/.test(e.stderr));assert.deepEqual(await readFile(join(c.mediaDir,f.bytes.storage_key)),f.png);assert.equal(await readFile(orphan,'utf8'),'keep until migration');await assert.rejects(()=>createBackup(c),/Existing SQLite database detected/);assert.deepEqual(await fileDigest(f.dbFile),original);
  await migrateSqlite(c);const unlock=acquireLock(f.dbFile);try{await assert.rejects(gc,e=>/Stop it first/.test(e.stderr));}finally{unlock();}assert.equal(await readFile(orphan,'utf8'),'keep until migration');
  const result=await gc();assert.match(result.stdout,/files: 1/);await assert.rejects(()=>readFile(orphan),/ENOENT/);assert.deepEqual(await readFile(join(c.mediaDir,f.bytes.storage_key)),f.png);assert.deepEqual(await fileDigest(f.dbFile),original);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('logical backups restore between explicit SQLite and MySQL without changing raw course rows or media',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'dual-backup-'));let sqlite,mysqlDb,restored;
 try{const f=await fixture(dir),original=await fileDigest(f.dbFile),base={dbEngine:'sqlite',dbFile:f.dbFile,mediaDir:f.mediaDir,tempDir:join(dir,'tmp'),backupDir:join(dir,'backups'),limits:{jsonBytes:40*1048576}},snapshot=await createBackup(base),mysql=await testConfig({dbFile:join(dir,'absent.sqlite'),mediaDir:join(dir,'mysql-copy','media'),backupDir:join(dir,'mysql-backups')});await restoreBackup(snapshot,join(dir,'mysql-copy'),{config:mysql});mysqlDb=await openStore(mysql);assert.equal((await mysqlDb.get('SELECT document FROM courses WHERE id=?',f.course.id)).document,JSON.stringify(f.course));const marker=await mysqlDb.get('SELECT value FROM settings WHERE `key`=?','storage:sqlite-migration');assert.ok(marker);await mysqlDb.run('DELETE FROM settings WHERE `key`=?','storage:sqlite-migration');assert.ok(sameDigests(f.digests,await tableDigests(mysqlDb)));await mysqlDb.run('INSERT INTO settings VALUES(?,?)','storage:sqlite-migration',marker.value);const expected=await tableDigests(mysqlDb),back=await createBackup(mysql,{db:mysqlDb}),target=join(dir,'sqlite-copy'),c={...base,dbFile:join(target,'studio.sqlite'),mediaDir:join(target,'media')};await restoreBackup(back,target,{config:c});restored=await openStore(c);assert.ok(sameDigests(expected,await tableDigests(restored)));assert.deepEqual(await readFile(join(c.mediaDir,f.bytes.storage_key)),f.png);assert.deepEqual(await fileDigest(f.dbFile),original);
 }finally{await sqlite?.close();await mysqlDb?.close();await restored?.close();await rm(dir,{recursive:true,force:true});}
});
