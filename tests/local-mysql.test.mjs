import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {runMigrations} from '../src/server/migrations.js';
import {loadConfig} from '../src/server/config.js';
import {startStudio} from '../src/server/bootstrap.js';
import {startLocalMysql} from '../src/server/local-mysql.js';
import {passwordHash} from '../src/server/security.js';
import {newCourse} from '../public/core.js';
import {fileDigest} from '../src/server/database-transfer.js';
import {importInstallation} from '../scripts/import-installation.mjs';
const freePort=async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const port=s.address().port;await new Promise(r=>s.close(r));return port;};
test('portable importer copies stopped SQLite/WAL and custom media paths into a fresh folder, preserving the old installation',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'studio-old-import-'));try{const old=join(dir,'old'),next=join(dir,'new');await mkdir(join(old,'custom'),{recursive:true});await mkdir(next);
  const db=new DatabaseSync(join(old,'custom/studio.sqlite'));runMigrations(db);db.exec('PRAGMA journal_mode=WAL');db.prepare('INSERT INTO settings VALUES(?,?)').run('test','{"text":"Курс 😃"}');
  await mkdir(join(old,'custom/media'));await writeFile(join(old,'custom/media/test'),'same bytes');await writeFile(join(old,'.env'),'DB_FILE=custom/studio.sqlite\nMEDIA_DIR=custom/media\nPORT=3001\n');const before=await fileDigest(join(old,'custom/studio.sqlite'));
  await importInstallation(old,next);assert.deepEqual(await fileDigest(join(old,'custom/studio.sqlite')),before);assert.equal(await readFile(join(next,'data/media/test'),'utf8'),'same bytes');assert.match(await readFile(join(next,'.env'),'utf8'),/DB_FILE=data\/studio.sqlite/);
  const copy=new DatabaseSync(join(next,'data/studio.sqlite'));assert.equal(copy.prepare('SELECT value FROM settings WHERE key=?').get('test').value,'{"text":"Курс 😃"}');copy.close();db.close();await assert.rejects(()=>importInstallation(old,next),/already has/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('managed local MySQL starts, migrates SQLite, shuts down cleanly and reopens with the same courses and identities',{skip:!process.env.TEST_MYSQL_BIN},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'studio-local-mysql-'));let app;
 try{await mkdir(join(dir,'data'));const legacy=join(dir,'data/studio.sqlite'),old=new DatabaseSync(legacy);runMigrations(old);const cdoc=newCourse('Локальный курс 😃'),id=crypto.randomUUID(),at=new Date().toISOString();old.prepare('INSERT INTO users VALUES(?,?,?,?,?,?)').run(id,'local@example.org','Local',passwordHash('long-local-password'),'admin',at);old.prepare('INSERT INTO courses VALUES(?,?,?,?,?)').run(cdoc.id,id,7,JSON.stringify(cdoc),at);old.prepare('INSERT INTO revisions VALUES(?,?,?,?,?)').run(cdoc.id,7,JSON.stringify(cdoc),id,at);old.close();const before=await fileDigest(legacy);
  const c=loadConfig({DB_FILE:legacy,MYSQL_MODE:'local',MYSQL_PORT:String(await freePort()),MYSQL_USER:'studio',MYSQL_PASSWORD:'local-test-password-at-least-24-characters',MYSQL_BIN:process.env.TEST_MYSQL_BIN,BACKUP_DIR:join(dir,'backups')});
  for(let n=0;n<2;n++){app=await startStudio(c);assert.equal((await app.db.get('SELECT id,revision FROM courses')).id,cdoc.id);assert.equal((await app.db.get('SELECT revision FROM courses')).revision,7);assert.equal((await app.db.get('SELECT COUNT(*) AS n FROM users')).n,1);const shared=await startLocalMysql(c);await shared();assert.ok(await app.db.get('SELECT 1'));await app.stopDatabase();app=null;}
  assert.deepEqual(await fileDigest(legacy),before);assert.equal(JSON.parse(await readFile(join(c.mysqlDataDir,'course-studio-local.json'),'utf8')).ready,true);
  const foreign=join(dir,'foreign');await mkdir(foreign);await writeFile(join(foreign,'leave-me'),'safe');await assert.rejects(()=>startLocalMysql({...c,mysqlDataDir:foreign}),/not empty/);assert.equal(await readFile(join(foreign,'leave-me'),'utf8'),'safe');
 }finally{if(app)await app.stopDatabase();await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200});}
});
