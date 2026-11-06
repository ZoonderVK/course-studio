import {readFile,writeFile,cp,mkdir,rename,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {resolve,join,basename} from 'node:path';
import {hostname} from 'node:os';
import {fileURLToPath} from 'node:url';
import {loadConfig} from '../src/server/config.js';
import {createBackup} from './backup.mjs';
import {assertStopped} from '../src/server/process-lock.js';
export async function applyOfflineUpdate(source,target){
 source=resolve(source);target=resolve(target);if(source===target)throw Error('Распакуйте новый архив во временную отдельную папку');
 const pkg=JSON.parse(await readFile(join(source,'app/package.json'),'utf8'));if(pkg.name!=='course-studio')throw Error('Неверный архив');
 const raw=await readFile(join(target,'.env'),'utf8'),env=parseEnv(raw),previous=process.cwd();let c;
 try{process.chdir(target);c=loadConfig({DB_ENGINE:env.MYSQL_DATABASE||env.MYSQL_MODE?'mysql':'sqlite',...env});c.dbFile=resolve(c.dbFile);}finally{process.chdir(previous);}
 if(c.serverName&&c.serverName.toLowerCase()!==hostname().toLowerCase())throw Error('Обновление выполните на основном ПК '+c.serverName);
 if(c.dbEngine==='mysql'){const marker=join(c.mysqlDataDir,'course-studio-local.json');if(env.DB_ENGINE==='mysql'||!existsSync(marker)||JSON.parse(await readFile(marker,'utf8')).ready!==false)throw Error('Для действующей MySQL используйте серверное обновление. Для SQLite сначала нужен проверенный backup/restore.');}
 if(!existsSync(c.dbFile))throw Error('Не найдена существующая SQLite');assertStopped(c.dbFile);
 const backup=await createBackup({...c,dbEngine:'sqlite'}),stage=join(target,'code-update-'+crypto.randomUUID()),save=join(backup,'previous-code');await mkdir(stage);await mkdir(save);
 const names=['app','runtime','Course Studio.exe','Start Course Studio.cmd','Apply update.cmd','Update Course Studio.cmd','Import existing installation.cmd','START-HERE.md'];
 const moved=[];
 try{
  for(const name of names)if(existsSync(join(source,name)))await cp(join(source,name),join(stage,name),{recursive:true});
  for(const name of names){if(!existsSync(join(stage,name)))continue;const old=existsSync(join(target,name));if(old)await rename(join(target,name),join(save,name));try{await rename(join(stage,name),join(target,name));moved.push({name,old});}catch(e){if(old)await rename(join(save,name),join(target,name));throw e;}}
  let text=raw;const line='DB_ENGINE=sqlite';text=/^DB_ENGINE=.*$/m.test(text)?text.replace(/^DB_ENGINE=.*$/m,line):text.trimEnd()+'\n'+line+'\n';const pending=join(target,'.env.update-'+crypto.randomUUID());await writeFile(pending,text,{mode:0o600});await rename(pending,join(target,'.env'));
 }catch(e){for(const item of moved.reverse()){await rename(join(target,item.name),join(stage,item.name));if(item.old)await rename(join(save,item.name),join(target,item.name));}throw e;}
 finally{await rm(stage,{recursive:true,force:true});}
 return {backup,version:pkg.version};
}
if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url))try{if(!process.argv[2])throw Error('Перетащите существующую папку конструктора на Apply update.cmd НОВОГО архива');const result=await applyOfflineUpdate(resolve(import.meta.dirname,'../..'),process.argv[2]);console.log('Обновлено до '+result.version+'\nРезервная копия: '+result.backup+'\nЗапустите Course Studio.exe и выберите прежнюю папку исходников. Импорт SQLite выполнится с проверкой и резервной копией.');}catch(e){console.error(e.message);process.exitCode=1;}
