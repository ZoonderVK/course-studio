import {DatabaseSync,backup} from 'node:sqlite';
import {existsSync} from 'node:fs';
import {mkdir,copyFile,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {runMigrations} from './migrations.js';
import {acquireLock} from './process-lock.js';
import {createMediaStore} from './media-store.js';
import {copyVerifiedAsset} from './backup-storage.js';
import {transferTables,tableSelect,insertRow,tableDigests,sqliteDigests,sameDigests,fileDigest} from './database-transfer.js';

// Convert only a local snapshot. Original SQLite and media remain untouched.
export async function importLegacyWorkspace(db,c){
 if(!db.workspace||!c.legacyConfig||await db.get('SELECT 1 FROM settings WHERE `key`=?','storage:legacy-workspace'))return;
 const old=c.legacyConfig,source=resolve(old.dbFile);
 if(old.dbEngine==='mysql'){
  let state;try{state=JSON.parse(await readFile(join(old.mysqlDataDir,'course-studio-local.json'),'utf8'));}catch{}
  if(old.explicitMysql||state?.ready!==false)throw Error('В этой папке настроена MySQL. Сначала восстановите её проверенную резервную копию в SQLite; старая SQLite может быть неактуальна.');
 }
 if(!existsSync(source))return;
 const unlock=acquireLock(source),scratch=join(c.tempDir,'legacy-'+randomUUID()),dest=join(c.workspaceDir,'backups','sqlite-before-files-'+randomUUID());let snapshot;
 try{
  await mkdir(scratch,{recursive:true});await mkdir(dest,{recursive:true});
  const original=new DatabaseSync(source,{readOnly:true});try{if(original.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Повреждена исходная SQLite');await backup(original,join(scratch,'original.sqlite'));}finally{original.close();}
  await copyFile(join(scratch,'original.sqlite'),join(dest,'original.sqlite'));
  if(existsSync(join(c.workspaceDir,'.env')))await copyFile(join(c.workspaceDir,'.env'),join(dest,'environment.env'));
  await copyFile(join(scratch,'original.sqlite'),join(scratch,'converted.sqlite'));snapshot=new DatabaseSync(join(scratch,'converted.sqlite'));snapshot.exec('PRAGMA foreign_keys=ON');runMigrations(snapshot);
  const media=createMediaStore(null,{mediaDir:join(dest,'media'),tempDir:scratch});
  if(snapshot.prepare("SELECT 1 FROM sqlite_master WHERE name='legacy_assets'").get()){
   for(const a of snapshot.prepare('SELECT * FROM legacy_assets').iterate())if(!snapshot.prepare('SELECT 1 FROM assets WHERE id=?').get(a.id)){const s=media.putBuffer(a.bytes);snapshot.prepare('INSERT INTO assets VALUES(?,?,?,?,?,?,?)').run(a.id,a.course_id,a.name,a.mime,s.storage_key,s.sha256,s.size);}
   snapshot.exec('DROP TABLE legacy_assets');
  }
  if(snapshot.prepare('PRAGMA foreign_key_check').all().length)throw Error('В исходной SQLite нарушены связи');
  for(const a of snapshot.prepare('SELECT * FROM assets').iterate()){
   if(!existsSync(join(dest,'media',a.storage_key)))await copyVerifiedAsset(a,old.mediaDir,join(dest,'media'));
   await copyVerifiedAsset(a,join(dest,'media'),c.mediaDir);
  }
  // Preserve historical attribution; credentials stay only in the old backup.
  snapshot.exec("DELETE FROM sessions; UPDATE users SET password_hash='!offline-no-password';");
  const expected=sqliteDigests(snapshot);
  await db.transaction(async()=>{
   if(await db.get('SELECT 1 FROM settings WHERE `key`=?','storage:legacy-workspace'))return;
   if(await db.get('SELECT 1 FROM users LIMIT 1')||await db.get('SELECT 1 FROM courses LIMIT 1'))throw Error('Общая библиотека уже непуста: автоматическое объединение старой SQLite остановлено.');
   for(const t of transferTables)for(const row of snapshot.prepare(tableSelect(t)).iterate())await insertRow(db,t,row);
   if(!sameDigests(expected,await tableDigests(db)))throw Error('Проверка переноса не прошла; исходники не опубликованы.');
   await db.run('INSERT INTO settings(`key`,value) VALUES(?,?) AS incoming ON DUPLICATE KEY UPDATE value=incoming.value','storage:legacy-workspace',JSON.stringify({source,backup:dest,tables:expected}));
  });
  await writeFile(join(dest,'verified.json'),JSON.stringify({format:'course-studio-workspace-import',version:1,tables:expected,original:await fileDigest(join(dest,'original.sqlite'))}),{mode:0o600});
 }finally{snapshot?.close();unlock();await rm(scratch,{recursive:true,force:true});}
}
