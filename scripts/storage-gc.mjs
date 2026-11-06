import {startLocalMysql} from '../src/server/local-mysql.js';
import {readdir,stat,unlink} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {loadConfig} from '../src/server/config.js';
import {openStore} from '../src/server/store.js';
import {assertLegacyMigrated} from '../src/server/legacy-guard.js';
import {assertStopped} from '../src/server/process-lock.js';
const c=loadConfig();let db,stop;try{if(c.workspaceDir)throw Error('GC общей папки отключён: независимые экземпляры могут ещё публиковать медиа.');if(existsSync(c.dbFile))assertStopped(c.dbFile);stop=await startLocalMysql(c);db=await openStore(c);await assertLegacyMigrated(db,c);await db.maintenance(async()=>{
 const used=new Set((await db.all('SELECT DISTINCT storage_key FROM assets')).map(a=>a.storage_key));let files=0,bytes=0;const apply=process.argv.includes('--apply');
 if(existsSync(c.mediaDir))for(const dir of await readdir(c.mediaDir)){if(!/^[a-f0-9]{2}$/.test(dir))continue;for(const name of await readdir(join(c.mediaDir,dir))){const key=dir+'/'+name;if(!/^[a-f0-9]{64}$/.test(name)||used.has(key))continue;const path=join(c.mediaDir,key);bytes+=(await stat(path)).size;files++;if(apply)await unlink(path);}}
 console.log({mode:apply?'deleted':'dry-run',files,bytes});
 });}catch(e){console.error(e.message);process.exitCode=1;}finally{await db?.close();await stop?.();}
