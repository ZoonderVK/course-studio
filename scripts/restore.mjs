import {startLocalMysql} from '../src/server/local-mysql.js';
import {readFile,mkdir,readdir,copyFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {loadConfig} from '../src/server/config.js';
import {openStore} from '../src/server/store.js';
import {copyVerifiedAsset} from '../src/server/backup-storage.js';
import {transferTables,backupRows,requireEmpty,insertRow,tableDigests,sameDigests,fileDigest} from '../src/server/database-transfer.js';
export async function restoreBackup(source,target,{config,db:provided}={}){
 const meta=JSON.parse(await readFile(join(source,'backup.json'),'utf8'));if(meta.format!=='course-studio-backup'||![1,2].includes(meta.version))throw Error('Invalid backup');
 await mkdir(target,{recursive:true,mode:0o700});if((await readdir(target)).length)throw Error('Restore target must be empty');
 if(meta.version===1){
  // Restore old snapshots without modifying them; migrate:mysql imports this copy.
  const old=new DatabaseSync(join(source,'studio.sqlite'),{readOnly:true});try{
   if(old.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Corrupt database');
   for(const a of old.prepare('SELECT DISTINCT storage_key,sha256,size FROM assets').iterate()){
    if(!meta.assets.some(b=>b.storage_key===a.storage_key&&b.sha256===a.sha256&&b.size===a.size))throw Error('Missing backup media');
    await copyVerifiedAsset(a,join(source,'media'),join(target,'media'));
   }
  }finally{old.close();}await copyFile(join(source,'studio.sqlite'),join(target,'studio.sqlite'));return target;
 }
 if(!config&&!provided)throw Error('Restore requires target configuration');
 if(meta.mode==='files'&&!config?.offline&&!provided?.workspace)throw Error('Desktop backup has author signatures without passwords. Restore in desktop mode; transfer courses to a server through source ZIP.');
 if(!(meta.backend==='mysql'&&meta.schemaVersion===1||meta.backend==='sqlite'&&meta.schemaVersion===4))throw Error('Unsupported backup version');
 const actual=await fileDigest(join(source,'database.jsonl'));if(actual.sha256!==meta.database?.sha256||actual.size!==meta.database?.size)throw Error('Corrupt backup database');
 const db=provided||await openStore(config);try{return await db.maintenance(async()=>{
  await requireEmpty(db);
  // Verify all files before inserting any metadata. Destination must be new.
  for await(const item of backupRows(join(source,'database.jsonl')))if(item.table==='assets')await copyVerifiedAsset(item.row,join(source,'media'),join(target,'media'));
  await db.transaction(async()=>{
   await requireEmpty(db);
   for await(const item of backupRows(join(source,'database.jsonl'))){const t=transferTables.find(t=>t.name===item.table);if(!t)throw Error('Unknown backup table');await insertRow(db,t,item.row);}
   if(!sameDigests(meta.tables,await tableDigests(db)))throw Error('Backup verification failed; restore rolled back.');
   if(db.dialect==='mysql'&&meta.backend==='sqlite')await db.run('INSERT INTO settings(`key`,value) VALUES(?,?) AS incoming ON DUPLICATE KEY UPDATE value=incoming.value','storage:sqlite-migration',JSON.stringify({format:1,fromBackup:source,at:new Date().toISOString()}));
  });return target;
 });}finally{if(!provided)await db.close();}
}
if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url)){let stop;try{const [s,t]=process.argv.slice(2);if(!s||!t)throw Error('Usage: npm run restore -- <backup> <NEW empty data directory>');const c=loadConfig();stop=await startLocalMysql(c);console.log(await restoreBackup(resolve(s),resolve(t),{config:c}));}catch(e){console.error(e.message);process.exitCode=1;}finally{await stop?.();}}
