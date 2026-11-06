import {readFile,writeFile,cp,mkdir,rename,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {resolve,join,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {loadConfig} from '../src/server/config.js';
import {createBackup} from './backup.mjs';
import {assertStopped} from '../src/server/process-lock.js';

export async function applyOfflineUpdate(source,target,{workspace}={}){
 source=resolve(source);target=resolve(target);if(source===target||source.startsWith(target+sep)||target.startsWith(source+sep))throw Error('Распакуйте новый архив во временную отдельную папку');
 const pkg=JSON.parse(await readFile(join(source,'app/package.json'),'utf8'));if(pkg.name!=='course-studio')throw Error('Неверный архив');
 const configFile=join(target,'.env'),raw=existsSync(configFile)?await readFile(configFile,'utf8'):'',env=parseEnv(raw),previous=process.cwd();let c;
 if(!workspace&&existsSync(join(target,'.course-studio','HEAD.json')))workspace=target;
 if(!workspace&&process.platform==='win32'&&process.env.LOCALAPPDATA){const key=createHash('sha256').update(target.toLowerCase()).digest('hex').slice(0,16).toUpperCase(),file=join(process.env.LOCALAPPDATA,'CourseStudio','launcher-'+key+'.txt');if(existsSync(file))workspace=(await readFile(file,'utf8')).replace(/^\uFEFF/,'').trim();}
 if(workspace){
  workspace=resolve(workspace);if(!existsSync(join(workspace,'.course-studio','HEAD.json')))throw Error('Не найдена выбранная файловая библиотека. Данные не изменены.');
  c=loadConfig({...env,DB_ENGINE:'sqlite',STUDIO_MODE:'desktop',HOST:'127.0.0.1',WORKSPACE_DIR:workspace,MEDIA_DIR:join(workspace,'media'),TEMP_DIR:join(tmpdir(),'CourseStudio','update'),BACKUP_DIR:join(workspace,'backups')});c.environmentFile=existsSync(configFile)?configFile:null;
 }else{
  if(!raw)throw Error('Сначала откройте прежнюю программу и выберите папку курсов либо укажите папку прежней SQLite-установки.');
  try{process.chdir(target);c=loadConfig({DB_ENGINE:env.MYSQL_DATABASE||env.MYSQL_MODE?'mysql':'sqlite',...env});c.dbFile=resolve(c.dbFile);c.environmentFile=configFile;}finally{process.chdir(previous);}
  if(c.dbEngine==='mysql'){const marker=join(c.mysqlDataDir,'course-studio-local.json');if(env.DB_ENGINE==='mysql'||!existsSync(marker)||JSON.parse(await readFile(marker,'utf8')).ready!==false)throw Error('Для действующей MySQL используйте серверное обновление. Для SQLite сначала нужен проверенный backup/restore.');}
  if(!existsSync(c.dbFile))throw Error('Не найдена существующая SQLite');assertStopped(c.dbFile);c.dbEngine='sqlite';
 }
 const backup=await createBackup(c),stage=join(target,'code-update-'+randomUUID()),save=join(backup,'previous-code');await mkdir(stage);await mkdir(save);
 const names=['app','runtime','Course Studio.exe','Start Course Studio.cmd','Apply update.cmd','Update Course Studio.cmd','Import existing installation.cmd','START-HERE.md'],moved=[];
 try{
  for(const name of names)if(existsSync(join(source,name)))await cp(join(source,name),join(stage,name),{recursive:true});
  for(const name of names){if(!existsSync(join(stage,name)))continue;const old=existsSync(join(target,name));if(old){await cp(join(target,name),join(save,name),{recursive:true});await rename(join(target,name),join(stage,'previous-'+name));}try{await rename(join(stage,name),join(target,name));moved.push({name,old});}catch(e){if(old)await rename(join(stage,'previous-'+name),join(target,name));throw e;}}
  if(raw&&!workspace){const line='DB_ENGINE=sqlite',text=/^DB_ENGINE=.*$/m.test(raw)?raw.replace(/^DB_ENGINE=.*$/m,line):raw.trimEnd()+'\n'+line+'\n',pending=join(target,'.env.update-'+randomUUID());await writeFile(pending,text,{mode:0o600});await rename(pending,configFile);}
 }catch(e){for(const item of moved.reverse()){await rename(join(target,item.name),join(stage,item.name));if(item.old)await rename(join(stage,'previous-'+item.name),join(target,item.name));}throw e;}
 finally{await rm(stage,{recursive:true,force:true});}
 return {backup,version:pkg.version};
}
if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url))try{if(!process.argv[2])throw Error('Перетащите существующую папку конструктора на Apply update.cmd НОВОГО архива');const result=await applyOfflineUpdate(resolve(import.meta.dirname,'../..'),process.argv[2]);console.log('Обновлено до '+result.version+'\nРезервная копия: '+result.backup+'\nЗапустите Course Studio.exe и выберите прежнюю папку исходников.');}catch(e){console.error(e.message);process.exitCode=1;}
