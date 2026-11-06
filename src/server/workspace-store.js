import {DatabaseSync} from 'node:sqlite';
import {AsyncLocalStorage} from 'node:async_hooks';
import {mkdir,mkdtemp,open,readFile,rename,rm,unlink,rmdir,readdir} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import {join} from 'node:path';
import {hostname,tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {runMigrations} from './migrations.js';
import {sqliteSql} from './sqlite-store.js';
import {assertLocalSqlite} from './windows-storage.js';
import {transferTables,fileDigest,quoted} from './database-transfer.js';

const tables=new Map(transferTables.map(t=>[t.name,t])),idPattern=/^[a-f0-9-]{36}$/;
const error=(status,message)=>Object.assign(Error(message),{status});
async function durableFile(file,text){const f=await open(file,'wx',0o600);try{await f.writeFile(text);await f.sync();}finally{await f.close();}}
async function* lines(file){const stream=createReadStream(file),reader=createInterface({input:stream,crlfDelay:Infinity});try{for await(const line of reader)yield JSON.parse(line);}finally{reader.close();stream.destroy();}}

// No SQLite file is ever opened on the share. SQLite is a disposable local
// projection of immutable, row-based commits. A single atomic HEAD replacement
// publishes an entire operation, including linked trainers and revision history.
export async function openWorkspaceStore(config){
 const folder=config.workspaceDir,meta=join(folder,'.course-studio'),commits=join(meta,'commits'),lock=join(meta,'write.lock');
 await mkdir(commits,{recursive:true});await mkdir(config.tempDir,{recursive:true});
 const cache=await mkdtemp(join(config.tempDir||tmpdir(),'workspace-'));assertLocalSqlite(join(cache,'cache.sqlite'));const raw=new DatabaseSync(join(cache,'cache.sqlite'));
 raw.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');runMigrations(raw);raw.function('JSON_UNQUOTE',{deterministic:true},v=>v);
 raw.exec('CREATE TEMP TABLE workspace_changes(seq INTEGER PRIMARY KEY,table_name TEXT NOT NULL,pk TEXT NOT NULL);');
 for(const t of transferTables)for(const operation of ['INSERT','UPDATE','DELETE']){
  const source=operation==='DELETE'?'old':'new',keys=t.keys.map(k=>source+'.'+quoted(k)).join(',');
  raw.exec(`CREATE TEMP TRIGGER workspace_${t.name}_${operation} AFTER ${operation} ON main.${quoted(t.name)} BEGIN INSERT INTO workspace_changes(table_name,pk) VALUES('${t.name}',json_array(${keys})); END;`);
 }
 let head=null,closing,poisoned=false,tail=Promise.resolve();const context=new AsyncLocalStorage(),token={};
 const queue=fn=>{const task=tail.then(()=>{if(closing)throw Error('Workspace is closed');if(poisoned)throw Error('Перезапустите конструктор: локальный индекс требует восстановления.');return fn();});tail=task.catch(()=>{});return task;};
 const headFile=join(meta,'HEAD.json');
 async function readHead(){try{const h=JSON.parse(await readFile(headFile,'utf8'));if(h.format!=='course-studio-files'||h.version!==1||!idPattern.test(h.id)||!Number.isSafeInteger(h.size)||!/^[a-f0-9]{64}$/.test(h.sha256))throw Error('Неизвестный или повреждённый формат общей папки');return h;}catch(e){if(e.code==='ENOENT')return null;throw e;}}
 async function apply(change){
  const t=tables.get(change.table);if(!t||!Array.isArray(change.key)||change.key.length!==t.keys.length)throw Error('Invalid workspace record');
  if(change.row===null){raw.prepare('DELETE FROM '+quoted(t.name)+' WHERE '+t.keys.map(k=>quoted(k)+'=?').join(' AND ')).run(...change.key);return;}
  const row=change.row;if(!row||Object.keys(row).length!==t.columns.length||t.columns.some(k=>!Object.hasOwn(row,k))||t.keys.some((k,i)=>row[k]!==change.key[i]))throw Error('Invalid workspace row');
  const update=t.columns.filter(k=>!t.keys.includes(k)).map(k=>quoted(k)+'=excluded.'+quoted(k)).join(',');
  raw.prepare('INSERT INTO '+quoted(t.name)+'('+t.columns.map(quoted).join(',')+') VALUES('+t.columns.map(()=>'?').join(',')+') ON CONFLICT('+t.keys.map(quoted).join(',')+') DO UPDATE SET '+update).run(...t.columns.map(k=>row[k]));
 }
 async function refresh(){
  const next=await readHead();
  if(!next){
   const sourceFiles=await readdir(join(folder,'courses')).catch(e=>{if(e.code==='ENOENT')return [];throw e;});
   if(head||(await readdir(commits)).length||sourceFiles.length)throw Error('Не найден HEAD.json существующей библиотеки. Исходники сохранены; восстановите полную согласованную копию папки.');
  }
  if(next?.id===head?.id)return;
  const pending=[];let cursor=next;const seen=new Set();
  while(cursor&&cursor.id!==head?.id){
   if(!idPattern.test(cursor.id)||seen.has(cursor.id))throw Error('Повреждена история общей папки');seen.add(cursor.id);
   const file=join(commits,cursor.id+'.jsonl'),actual=await fileDigest(file);if(actual.size!==cursor.size||actual.sha256!==cursor.sha256)throw Error('Неполная запись общей папки. Сохранение остановлено.');
   const iterator=lines(file);let header;try{header=(await iterator.next()).value;}finally{await iterator.return();}
   if(header?.format!=='course-studio-commit'||header.version!==1||header.id!==cursor.id||header.schemaVersion!==4)throw Error('Обновите конструктор: неподдерживаемая версия исходников');
   pending.push({file,header});cursor=header.parent;
  }
  if(head&&cursor?.id!==head.id)throw Error('История общей папки была заменена. Перезапустите конструктор.');
  raw.exec('BEGIN; PRAGMA defer_foreign_keys=ON;');
  try{for(const {file}of pending.reverse()){let first=true;for await(const record of lines(file)){if(first){first=false;continue;}await apply(record);}}raw.exec('DELETE FROM workspace_changes; COMMIT;');head=next;}
  catch(e){raw.exec('ROLLBACK');throw e;}
 }
 async function acquire(){
  const deadline=Date.now()+(config.workspaceLockTimeout||10000),owner={id:randomUUID(),computer:hostname(),pid:process.pid,startedAt:new Date().toISOString()};
  for(;;){try{await mkdir(lock);break;}catch(e){if(e.code!=='EEXIST')throw e;if(Date.now()>=deadline)throw error(423,'Общая папка занята сохранением. Повторите действие. Если программа завершилась аварийно, попросите ответственного проверить блокировку.');await delay(80);}}
  try{await durableFile(join(lock,'owner.json'),JSON.stringify(owner));}catch(e){await rm(lock,{recursive:true,force:true});throw e;}
  return {async check(){const current=JSON.parse(await readFile(join(lock,'owner.json'),'utf8'));if(current.id!==owner.id)throw Error('Потеряна блокировка общей папки; сохранение остановлено.');},async release(){try{const current=JSON.parse(await readFile(join(lock,'owner.json'),'utf8'));if(current.id===owner.id){await unlink(join(lock,'owner.json'));await rmdir(lock);}}catch(e){if(e.code!=='ENOENT')throw e;}}};
 }
 async function publish(lease){
  if(!raw.prepare('SELECT 1 FROM workspace_changes LIMIT 1').get())return false;
  const id=randomUUID(),file=join(commits,id+'.jsonl'),f=await open(file,'wx',0o600);
  try{
   await f.writeFile(JSON.stringify({format:'course-studio-commit',version:1,schemaVersion:4,id,parent:head,createdAt:new Date().toISOString()})+'\n');
   const changed=raw.prepare('SELECT table_name,pk FROM workspace_changes GROUP BY table_name,pk ORDER BY min(seq)').iterate();
   for(const item of changed){const t=tables.get(item.table_name),key=JSON.parse(item.pk),row=raw.prepare('SELECT '+t.columns.map(quoted).join(',')+' FROM '+quoted(t.name)+' WHERE '+t.keys.map(k=>quoted(k)+'=?').join(' AND ')).get(...key)||null;
    const record={table:t.name,key,row};
    if(t.name==='courses'&&row){if(!idPattern.test(row.id))throw Error('Invalid course identity');const dir=join(folder,'courses',row.id);await mkdir(dir,{recursive:true});await durableFile(join(dir,id+'.json'),row.document);record.source='courses/'+row.id+'/'+id+'.json';}
    await f.writeFile(JSON.stringify(record)+'\n');
   }await f.sync();
  }finally{await f.close();}
  const next={format:'course-studio-files',version:1,id,...await fileDigest(file)};
  const stage=join(meta,'HEAD-'+id+'.part');await durableFile(stage,JSON.stringify(next));
  try{await lease.check();if((await readHead())?.id!==head?.id)throw Error('Общая папка изменилась во время сохранения');await rename(stage,headFile);head=next;}finally{await unlink(stage).catch(()=>{});}
  return true;
 }
 async function transact(fn,{readOnly=false}={}){
  if(context.getStore()===token)return fn();
  return queue(async()=>{const lease=readOnly?null:await acquire();let published=false;
   try{await refresh();return await context.run(token,async()=>{raw.exec('BEGIN; PRAGMA defer_foreign_keys=ON;');try{const result=await fn();if(readOnly&&raw.prepare('SELECT 1 FROM workspace_changes LIMIT 1').get())throw Error('Read-only workspace transaction attempted a write');if(!readOnly)published=await publish(lease);raw.exec('DELETE FROM workspace_changes; COMMIT;');return result;}catch(e){raw.exec('ROLLBACK');if(published)poisoned=true;throw e;}});}
   finally{await lease?.release();}
  });
 }
 const query=(kind,sql,args)=>{const work=()=>raw.prepare(sqliteSql(sql))[kind](...args);return context.getStore()===token?Promise.resolve().then(work):transact(work,{readOnly:kind!=='run'});};
 const db={dialect:'sqlite',workspace:true,config:{database:folder},get:(s,...a)=>query('get',s,a),all:(s,...a)=>query('all',s,a),run:(s,...a)=>query('run',s,a),
  exec(sql){if(/^DROP TABLE legacy_assets$/i.test(sql))return Promise.resolve();throw Error('Schema changes are not allowed in file workspaces');},transaction:transact,maintenance:fn=>fn(),
  close(){if(!closing)closing=tail.then(async()=>{raw.close();await rm(cache,{recursive:true,force:true});});return closing;}};
 try{await transact(()=>{}, {readOnly:true});return db;}catch(e){await db.close();throw e;}
}
