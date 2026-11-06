import {startLocalMysql} from '../src/server/local-mysql.js';
import {DatabaseSync,backup} from 'node:sqlite';
import {mkdir,writeFile,copyFile,chmod} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadConfig} from '../src/server/config.js';
import {openMysqlStore} from '../src/server/store.js';
import {acquireLock} from '../src/server/process-lock.js';
import {runMigrations} from '../src/server/migrations.js';
import {createMediaStore} from '../src/server/media-store.js';
import {copyVerifiedAsset} from '../src/server/backup-storage.js';
import {transferTables,tableSelect,quoted,sqliteDigests,tableDigests,sameDigests,requireEmpty,insertRow,fileDigest} from '../src/server/database-transfer.js';
export async function migrateSqlite(c,{source=c.dbFile,sourceMedia=c.mediaDir,db:provided}={}){
 source=resolve(source);if(!existsSync(source))throw Error('SQLite source does not exist; no database was created.');
 const unlock=acquireLock(source);let db,snapshot;
 try{
  db=provided||await openMysqlStore(c);if(db.dialect!=='mysql')throw Error('Migration target must be MySQL');return await db.maintenance(async()=>{
   await requireEmpty(db);
   const dest=join(c.backupDir,'sqlite-before-mysql-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomUUID().slice(0,8));await mkdir(dest,{recursive:true,mode:0o700});
   const original=new DatabaseSync(source,{readOnly:true});try{if(original.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Corrupt SQLite source');const versions=original.prepare('SELECT version FROM migrations').all();if(!versions.length||versions.some(v=>v.version>4))throw Error('Unsupported SQLite version; use the matching application.');await backup(original,join(dest,'original.sqlite'));}finally{original.close();}
   await copyFile(join(dest,'original.sqlite'),join(dest,'studio.sqlite'));await chmod(join(dest,'original.sqlite'),0o600);await chmod(join(dest,'studio.sqlite'),0o600);
   snapshot=new DatabaseSync(join(dest,'studio.sqlite'));snapshot.exec('PRAGMA foreign_keys=ON');runMigrations(snapshot);
   // Old BLOB installations are normalized only in the backup, one file at a time.
   const disk=createMediaStore(null,{...c,mediaDir:join(dest,'media'),tempDir:join(dest,'tmp')});
   if(snapshot.prepare("SELECT 1 FROM sqlite_master WHERE name='legacy_assets'").get()){
    for(const a of snapshot.prepare('SELECT * FROM legacy_assets').iterate()){if(snapshot.prepare('SELECT 1 FROM assets WHERE id=?').get(a.id))continue;const stored=disk.putBuffer(a.bytes);snapshot.prepare('INSERT INTO assets VALUES(?,?,?,?,?,?,?)').run(a.id,a.course_id,a.name,a.mime,stored.storage_key,stored.sha256,stored.size);}
    snapshot.exec('DROP TABLE legacy_assets');
   }
   if(snapshot.prepare('PRAGMA foreign_key_check').all().length)throw Error('SQLite has broken database references');
   const assets=snapshot.prepare('SELECT * FROM assets');for(const a of assets.iterate()){
    const own=join(dest,'media',a.storage_key);if(!existsSync(own))await copyVerifiedAsset(a,sourceMedia,join(dest,'media'));
    else {const actual=await fileDigest(own);if(actual.sha256!==a.sha256||actual.size!==a.size)throw Error('Corrupt backup media');}
    // Converted BLOBs exist only in the snapshot until copied here. EXCL keeps
    // existing source files intact and verifies them when directories coincide.
    await copyVerifiedAsset(a,join(dest,'media'),c.mediaDir);
   }
   const expected=sqliteDigests(snapshot),assetManifest=snapshot.prepare('SELECT DISTINCT storage_key,sha256,size FROM assets').all();
   if(c.environmentFile&&existsSync(c.environmentFile)){await copyFile(c.environmentFile,join(dest,'environment.env'));await chmod(join(dest,'environment.env'),0o600);}
   await writeFile(join(dest,'backup.json'),JSON.stringify({format:'course-studio-backup',version:1,appVersion:c.version,assets:assetManifest,tables:expected,original:await fileDigest(join(dest,'original.sqlite'))},null,2),{mode:0o600});
   await db.transaction(async()=>{
    await requireEmpty(db);
    for(const t of transferTables)for(const row of snapshot.prepare(tableSelect(t)+' ORDER BY '+t.keys.map(quoted).join(',')).iterate())await insertRow(db,t,row);
    const actual=await tableDigests(db);if(!sameDigests(expected,actual))throw Error('Migration verification failed; MySQL transaction rolled back.');
    await db.run('INSERT INTO settings(`key`,value) VALUES(?,?)','storage:sqlite-migration',JSON.stringify({format:1,at:new Date().toISOString(),backup:dest,tables:expected}));
   });
   await writeFile(join(dest,'migration.json'),JSON.stringify({format:'course-studio-mysql-migration',version:1,verified:true,tables:expected},null,2),{mode:0o600});
   return {backup:dest,tables:expected};
  });
 }finally{snapshot?.close();if(!provided)await db?.close();unlock();}
}
if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url)){let stop;try{const c=loadConfig(),i=process.argv.indexOf('--sqlite'),m=process.argv.indexOf('--media');stop=await startLocalMysql(c);console.log(JSON.stringify(await migrateSqlite(c,{source:i>=0?process.argv[i+1]:c.dbFile,sourceMedia:m>=0?process.argv[m+1]:c.mediaDir}),null,2));}catch(e){console.error(e.message);process.exitCode=1;}finally{await stop?.();}}
