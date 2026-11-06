// Copies a stopped SQLite installation into a NEW portable folder. The old
// installation remains a rollback copy; no directory is moved or overwritten.
import {readFile,writeFile,mkdir,readdir,cp} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {DatabaseSync,backup} from 'node:sqlite';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadConfig} from '../src/server/config.js';
import {acquireLock} from '../src/server/process-lock.js';
export async function importInstallation(source,target){
 source=resolve(source);target=resolve(target);if(source===target||source.startsWith(target+sep)||target.startsWith(source+sep))throw Error('Choose the OLD installation and a separate NEW portable folder');
 if(existsSync(join(target,'.env'))||existsSync(join(target,'data'))&&(await readdir(join(target,'data'))).length)throw Error('New installation already has configuration or data; nothing will be overwritten.');
 const raw=await readFile(join(source,'.env'),'utf8'),env=parseEnv(raw),previous=process.cwd();let c;
 try{process.chdir(source);c=loadConfig(env);c.dbFile=resolve(c.dbFile);}finally{process.chdir(previous);}
 if(env.DB_ENGINE==='mysql'||!env.DB_ENGINE&&(env.MYSQL_MODE||env.MYSQL_HOST||env.MYSQL_DATABASE))throw Error('This importer is for SQLite releases 1.1.x. Use the normal updater for MySQL installations.');
 if(!existsSync(c.dbFile))throw Error('Old SQLite database not found');const unlock=acquireLock(c.dbFile);
 try{await mkdir(join(target,'data'),{recursive:true});const db=new DatabaseSync(c.dbFile,{readOnly:true});try{if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Corrupt old database');await backup(db,join(target,'data/studio.sqlite'));}finally{db.close();}
  if(existsSync(c.mediaDir))await cp(c.mediaDir,join(target,'data/media'),{recursive:true,errorOnExist:true,force:false});
  let next=raw;for(const [key,value]of Object.entries({DB_ENGINE:'sqlite',DB_FILE:'data/studio.sqlite',MEDIA_DIR:'data/media',TEMP_DIR:'data/tmp',BACKUP_DIR:'backups'})){const re=new RegExp('^'+key+'=.*$','m');next=re.test(next)?next.replace(re,key+'='+value):next+'\n'+key+'='+value;}
  await writeFile(join(target,'.env'),next.trimEnd()+'\n',{flag:'wx',mode:0o600});return target;
 }finally{unlock();}
}
if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url))try{if(!process.argv[2])throw Error('Pass the OLD extracted CourseStudio folder');const home=resolve(import.meta.dirname,'../..');console.log('Imported into '+await importInstallation(process.argv[2],home)+'. Start the new Course Studio. Old installation and backups are unchanged.');}catch(e){console.error(e.message);process.exitCode=1;}
