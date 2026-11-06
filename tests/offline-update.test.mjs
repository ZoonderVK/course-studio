import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {openStore} from '../src/server/store.js';
import {loadConfig} from '../src/server/config.js';
import {newCourse} from '../public/core.js';
import {fileDigest} from '../src/server/database-transfer.js';
import {applyOfflineUpdate} from '../scripts/apply-offline-update.mjs';
const fixture=async(root)=>{const source=join(root,'new');await mkdir(join(source,'app'),{recursive:true});await mkdir(join(source,'runtime'));await writeFile(join(source,'app','package.json'),JSON.stringify({name:'course-studio',version:'1.3.0-rc.1'}));await writeFile(join(source,'app','code.txt'),'new code');await writeFile(join(source,'runtime','node.exe'),'test-only runtime');await writeFile(join(source,'Course Studio.exe'),'test-only launcher');return source;};
test('offline updater backs up stopped SQLite before code replacement and preserves settings, media and raw documents',async()=>{
 const root=await mkdtemp(join(tmpdir(),'offline-update-'));let db;
 try{const source=await fixture(root),target=join(root,'old'),id=randomUUID(),doc=newCourse('Не потерять курс');await mkdir(join(target,'app'),{recursive:true});await writeFile(join(target,'app','code.txt'),'old code');const env='DB_FILE=data/studio.sqlite\nMEDIA_DIR=data/media\nBACKUP_DIR=backups\nMAX_VIDEO_MB=77\n';await writeFile(join(target,'.env'),env);const c=loadConfig({DB_ENGINE:'sqlite',DB_FILE:join(target,'data','studio.sqlite')});db=await openStore(c);await db.run('INSERT INTO users VALUES(?,?,?,?,?,?)',id,'old@example.org','Old','hash','admin',new Date().toISOString());await db.run('INSERT INTO courses VALUES(?,?,?,?,?)',doc.id,id,4,JSON.stringify(doc),new Date().toISOString());await db.close();db=null;const before=await fileDigest(c.dbFile),result=await applyOfflineUpdate(source,target);
  assert.deepEqual(await fileDigest(c.dbFile),before);assert.equal(await readFile(join(target,'app','code.txt'),'utf8'),'new code');assert.equal(await readFile(join(result.backup,'previous-code','app','code.txt'),'utf8'),'old code');assert.match(await readFile(join(target,'.env'),'utf8'),/MAX_VIDEO_MB=77/);assert.match(await readFile(join(target,'.env'),'utf8'),/DB_ENGINE=sqlite/);assert.equal(await readFile(join(result.backup,'environment.env'),'utf8'),env);assert.ok((await readFile(join(result.backup,'database.jsonl'),'utf8')).includes(doc.id));
  await writeFile(join(target,'.env'),env+'DB_ENGINE=mysql\n');await assert.rejects(()=>applyOfflineUpdate(source,target),/действующей MySQL/);assert.deepEqual(await fileDigest(c.dbFile),before);
 }finally{await db?.close();await rm(root,{recursive:true,force:true});}
});
test('new no-env installations update code separately from selected shared sources and back up only that library',async()=>{
 const root=await mkdtemp(join(tmpdir(),'offline-update-files-'));let db;
 try{const source=await fixture(root),target=join(root,'program'),workspace=join(root,'Общая папка');await mkdir(join(target,'app'),{recursive:true});await writeFile(join(target,'app','code.txt'),'old');const c=loadConfig({DB_ENGINE:'sqlite',STUDIO_MODE:'desktop',WORKSPACE_DIR:workspace,TEMP_DIR:join(root,'temp'),MEDIA_DIR:join(workspace,'media'),BACKUP_DIR:join(workspace,'backups')});db=await openStore(c);await db.run('INSERT INTO settings VALUES(?,?)','library','unique-data');const head=await readFile(join(workspace,'.course-studio','HEAD.json'),'utf8');await db.close();db=null;const result=await applyOfflineUpdate(source,target,{workspace});assert.equal(await readFile(join(target,'app','code.txt'),'utf8'),'new code');assert.equal(await readFile(join(workspace,'.course-studio','HEAD.json'),'utf8'),head);assert.equal(JSON.parse(await readFile(join(result.backup,'backup.json'),'utf8')).mode,'files');assert.match(await readFile(join(result.backup,'database.jsonl'),'utf8'),/unique-data/);await assert.rejects(()=>readFile(join(result.backup,'environment.env')),{code:'ENOENT'});await assert.rejects(()=>readFile(join(target,'.env')),{code:'ENOENT'});
 }finally{await db?.close();await rm(root,{recursive:true,force:true});}
});
