import {DatabaseSync,backup} from 'node:sqlite';
import {mkdir,copyFile,writeFile} from 'node:fs/promises';
import {createReadStream,existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {loadConfig} from '../src/server/config.js';
export async function createBackup(c){const dest=join(c.backupDir,'studio-'+new Date().toISOString().replace(/[:.]/g,'-'));await mkdir(dest,{recursive:true,mode:0o700});const db=new DatabaseSync(c.dbFile,{readOnly:true});try{await backup(db,join(dest,'studio.sqlite'));}finally{db.close();}const snapshot=new DatabaseSync(join(dest,'studio.sqlite'),{readOnly:true});let assets;try{assets=snapshot.prepare('SELECT DISTINCT storage_key,sha256,size FROM assets').all();}finally{snapshot.close();}for(const a of assets){if(!/^[a-f0-9]{2}\/[a-f0-9]{64}$/.test(a.storage_key))throw Error('Invalid key');const out=join(dest,'media',a.storage_key);await mkdir(dirname(out),{recursive:true});await copyFile(join(c.mediaDir,a.storage_key),out);const hash=createHash('sha256');for await(const b of createReadStream(out))hash.update(b);if(hash.digest('hex')!==a.sha256)throw Error('Invalid media checksum');}if(existsSync('.env'))await copyFile('.env',join(dest,'environment.env'));await writeFile(join(dest,'backup.json'),JSON.stringify({format:'course-studio-backup',version:1,appVersion:c.version,assets},null,2),{mode:0o600});return dest;}
if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url))console.log(await createBackup(loadConfig()));
