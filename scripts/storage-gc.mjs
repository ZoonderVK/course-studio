import {readdir,stat,unlink} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {loadConfig} from '../src/server/config.js';
import {assertStopped} from '../src/server/process-lock.js';
const c=loadConfig();assertStopped(c.dbFile);const db=new DatabaseSync(c.dbFile,{readOnly:true});let used;try{used=new Set(db.prepare('SELECT DISTINCT storage_key FROM assets').all().map(a=>a.storage_key));if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='legacy_assets'").get())throw Error('Finish migration first');}finally{db.close();}let files=0,bytes=0;const apply=process.argv.includes('--apply');if(existsSync(c.mediaDir))for(const dir of await readdir(c.mediaDir)){if(!/^[a-f0-9]{2}$/.test(dir))continue;for(const name of await readdir(join(c.mediaDir,dir))){const key=dir+'/'+name;if(!/^[a-f0-9]{64}$/.test(name)||used.has(key))continue;const path=join(c.mediaDir,key);bytes+=(await stat(path)).size;files++;if(apply)await unlink(path);}}console.log({mode:apply?'deleted':'dry-run',files,bytes});
