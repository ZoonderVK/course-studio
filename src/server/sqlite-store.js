import {DatabaseSync} from 'node:sqlite';
import {AsyncLocalStorage} from 'node:async_hooks';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {runMigrations} from './migrations.js';
import {acquireLock} from './process-lock.js';
import {assertLocalSqlite} from './windows-storage.js';
// Only the two static upserts used by the shared repository need adaptation.
// Everything else (CONCAT, JSON_EXTRACT, quoted keys) is native in Node 24 SQLite.
export function sqliteSql(sql){
 return sql.replace(/\s+FOR (?:UPDATE|SHARE)\s*$/i,'')
  .replace(/\s+AS incoming ON DUPLICATE KEY UPDATE value=incoming\.value\s*$/i,' ON CONFLICT(`key`) DO UPDATE SET value=excluded.value')
  .replace(/\s+AS incoming ON DUPLICATE KEY UPDATE value=settings\.value\s*$/i,' ON CONFLICT(`key`) DO NOTHING')
  .replace(/\s+AS incoming ON DUPLICATE KEY UPDATE role=incoming\.role\s*$/i,' ON CONFLICT(course_id,user_id) DO UPDATE SET role=excluded.role');
}
export async function openSqliteStore(config,{migrate=true,lease=true}={}){
 const file=config.dbFile;if(lease&&migrate)assertLocalSqlite(file);if(file!==':memory:')mkdirSync(dirname(file),{recursive:true});
 const release=lease?acquireLock(file):()=>{};let raw;
 try{raw=new DatabaseSync(file,{readOnly:!migrate&&!lease});raw.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');if(migrate){raw.exec('PRAGMA journal_mode=WAL;');runMigrations(raw);}else{const versions=raw.prepare('SELECT version FROM migrations ORDER BY version').all();if(versions.length!==4||versions.some((r,i)=>r.version!==i+1))throw Error('Unsupported SQLite schema for backup; use the matching application version.');if(raw.prepare("SELECT 1 FROM sqlite_master WHERE name='legacy_assets'").get()&&raw.prepare('SELECT 1 FROM legacy_assets LIMIT 1').get())throw Error('Start the matching SQLite application to convert legacy media before logical backup.');}raw.function('JSON_UNQUOTE',{deterministic:true},v=>v);}
 catch(e){raw?.close();release();throw e;}
 const context=new AsyncLocalStorage(),token={},queue=(()=>{let tail=Promise.resolve();return fn=>{const work=tail.then(fn);tail=work.catch(()=>{});return work;};})();let closing;
 const dispatch=fn=>context.getStore()===token?Promise.resolve().then(fn):queue(fn);
 const query=(kind,sql,args)=>dispatch(()=>raw.prepare(sqliteSql(sql))[kind](...args));
 return {dialect:'sqlite',config:{database:file},
  get:(sql,...args)=>query('get',sql,args),all:(sql,...args)=>query('all',sql,args),run:(sql,...args)=>query('run',sql,args),exec:sql=>dispatch(()=>raw.exec(sqliteSql(sql))),
  transaction(fn,{readOnly=false}={}){if(context.getStore()===token)return fn();return queue(()=>context.run(token,async()=>{raw.exec(readOnly?'BEGIN':'BEGIN IMMEDIATE');try{const value=await fn();raw.exec('COMMIT');return value;}catch(e){raw.exec('ROLLBACK');throw e;}}));},
  async maintenance(fn){const unlock=acquireLock(file===':memory:'?':memory:':file+'.maintenance');try{return await fn();}finally{unlock();}},
  close(){return closing||=queue(()=>{try{raw.close();}finally{release();}});}
 };
}
