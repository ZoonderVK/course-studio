// CI acceptance of the actual Windows ZIP, including its own Node/MySQL and
// migration from a stopped legacy installation. All data is disposable.
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {runMigrations} from '../src/server/migrations.js';
import {newCourse,newBlock} from '../public/core.js';
import {passwordHash} from '../src/server/security.js';
import {createMediaStore} from '../src/server/media-store.js';
import {fileDigest} from '../src/server/database-transfer.js';
if(process.platform!=='win32')throw Error('Portable acceptance requires Windows');
const version=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version,archive=resolve(process.argv[2]||'releases/course-studio-'+version+'-windows-x64.zip'),dir=await mkdtemp(join(tmpdir(),'Course Studio portable ')),old=join(dir,'old'),dest=join(dir,'new'),home=join(dest,'CourseStudio');
const freePort=async()=>{const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;await new Promise(r=>server.close(r));return port;};
await mkdir(join(old,'data'),{recursive:true});await mkdir(dest);
execFileSync('powershell.exe',['-NoProfile','-Command',"Expand-Archive -LiteralPath '"+archive.replaceAll("'","''")+"' -DestinationPath '"+dest.replaceAll("'","''")+"'"],{stdio:'inherit'});
const db=new DatabaseSync(join(old,'data/studio.sqlite'));runMigrations(db);const id=randomUUID(),assetId=randomUUID(),course=newCourse('Курс из старой portable 😃'),at=new Date().toISOString(),svg='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="purple"/></svg>',disk=createMediaStore(null,{mediaDir:join(old,'data/media'),tempDir:join(old,'data/tmp')}),a=disk.putBuffer(Buffer.from(svg));course.assets=[{id:assetId,name:'Прежний файл.svg',mime:'image/svg+xml'}];const image=newBlock('image');image.content.src='asset:'+assetId;course.chapters[0].blocks=[image];
db.prepare('INSERT INTO users VALUES(?,?,?,?,?,?)').run(id,'portable@example.org','Portable',passwordHash('portable-ci-password'),'admin',at);db.prepare('INSERT INTO courses VALUES(?,?,?,?,?)').run(course.id,id,7,JSON.stringify(course),at);db.prepare('INSERT INTO revisions VALUES(?,?,?,?,?)').run(course.id,7,JSON.stringify(course),id,at);db.prepare('INSERT INTO assets VALUES(?,?,?,?,?,?,?)').run(assetId,course.id,course.assets[0].name,'image/svg+xml',a.storage_key,a.sha256,a.size);db.close();await writeFile(join(old,'.env'),'DB_FILE=data/studio.sqlite\nMEDIA_DIR=data/media\nPORT='+await freePort()+'\nHOST=127.0.0.1\n');
const before=await fileDigest(join(old,'data/studio.sqlite')),node=join(home,'runtime/node.exe');
try{
 execFileSync(node,[join(home,'app/scripts/import-installation.mjs'),old],{cwd:home,stdio:'inherit'});
 execFileSync(node,[join(home,'app/scripts/init.mjs'),'--local'],{cwd:home,stdio:'inherit'});
 const envPath=join(home,'.env');await writeFile(envPath,(await readFile(envPath,'utf8')).replace(/^MYSQL_PORT=.*$/m,'MYSQL_PORT='+await freePort()));
 const child=`import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import {loadEnvFile} from 'node:process';import {resolve} from 'node:path';loadEnvFile('.env');const {loadConfig}=await import(pathToFileURL(resolve('app/src/server/config.js'))),{startStudio}=await import(pathToFileURL(resolve('app/src/server/bootstrap.js'))),c=loadConfig();let app;try{for(let i=0;i<2;i++){app=await startStudio(c);await new Promise(r=>app.server.listen(c.port,c.host,r));const origin='http://127.0.0.1:'+c.port,r=await fetch(origin+'/api/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({email:'portable@example.org',password:'portable-ci-password'})});assert.equal(r.status,200);const cookie=r.headers.get('set-cookie').split(';')[0],session=await r.json(),record=await fetch(origin+'/api/courses/${course.id}',{headers:{Cookie:cookie}}).then(r=>r.json());assert.equal(record.course.id,'${course.id}');assert.equal(record.revision,7+i);const media=await fetch(origin+'/api/assets/${assetId}',{headers:{Cookie:cookie}});assert.equal(media.status,200);assert.equal(await media.text(),${JSON.stringify(svg)});if(i===0){record.course.title='Правки в MySQL';const save=await fetch(origin+'/api/courses/${course.id}',{method:'PUT',headers:{Origin:origin,Cookie:cookie,'X-CSRF-Token':session.csrf,'Content-Type':'application/json'},body:JSON.stringify({course:record.course,revision:7})});assert.equal(save.status,200);}else assert.equal(record.course.title,'Правки в MySQL');await new Promise(r=>app.server.close(r));await app.stopDatabase();app=null;}}finally{if(app){if(app.server.listening)await new Promise(r=>app.server.close(r));await app.stopDatabase();}}console.log('Portable ZIP: own Node/MySQL, legacy import, login, SVG, save and restart verified');`;
 execFileSync(node,['--input-type=module','-'],{cwd:home,input:child,stdio:['pipe','inherit','inherit']});
 const after=await fileDigest(join(old,'data/studio.sqlite'));if(before.sha256!==after.sha256||before.size!==after.size)throw Error('Old installation changed');console.log('Old portable installation remained unchanged');
}finally{await rm(dir,{recursive:true,force:true,maxRetries:20,retryDelay:250});}
