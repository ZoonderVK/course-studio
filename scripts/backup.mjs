import {startLocalMysql} from '../src/server/local-mysql.js';
import {mkdir,copyFile,writeFile,open,chmod} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadConfig} from '../src/server/config.js';
import {openStore} from '../src/server/store.js';
import {assertLegacyMigrated} from '../src/server/legacy-guard.js';
import {transferTables,tableRows,tableDigests,fileDigest} from '../src/server/database-transfer.js';
import {copyVerifiedAsset} from '../src/server/backup-storage.js';
export async function createBackup(c,{db:provided}={}){
 const db=provided||await openStore(c,{migrate:false,lease:false}),dest=join(c.backupDir,'studio-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomUUID().slice(0,8));
 try{await assertLegacyMigrated(db,c);return await db.maintenance(async()=>{
  await mkdir(dest,{recursive:true,mode:0o700});const file=await open(join(dest,'database.jsonl'),'wx',0o600);let tables;
  try{await db.transaction(async()=>{
   tables=await tableDigests(db);
   for(const t of transferTables)for await(const row of tableRows(db,t)){await file.writeFile(JSON.stringify({table:t.name,row})+'\n');if(t.name==='assets')await copyVerifiedAsset(row,c.mediaDir,join(dest,'media'));}
   await file.sync();
  },{readOnly:true});}finally{await file.close();}
  if(c.environmentFile&&existsSync(c.environmentFile)){await copyFile(c.environmentFile,join(dest,'environment.env'));await chmod(join(dest,'environment.env'),0o600);}
  const database=await fileDigest(join(dest,'database.jsonl'));await writeFile(join(dest,'backup.json'),JSON.stringify({format:'course-studio-backup',version:2,backend:db.dialect,...(db.workspace?{mode:'files'}:{}),schemaVersion:db.dialect==='mysql'?1:4,appVersion:c.version,database,tables},null,2),{mode:0o600});return dest;
 });}finally{if(!provided)await db.close();}
}
if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url)){let stop;try{const c=loadConfig();stop=await startLocalMysql(c);console.log(await createBackup(c));}catch(e){console.error(e.message);process.exitCode=1;}finally{await stop?.();}}
