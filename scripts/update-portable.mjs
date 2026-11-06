import {applyOfflineUpdate} from './apply-offline-update.mjs';
import {resolve,join,basename} from 'node:path';
import {readFile,cp,rename} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {loadEnvFile} from 'node:process';
import {loadConfig} from '../src/server/config.js';
import {createBackup} from './backup.mjs';
import {openStore} from '../src/server/store.js';
import {startLocalMysql} from '../src/server/local-mysql.js';
const app=resolve(import.meta.dirname,'..');if(basename(app)!=='app')throw Error('Use updater inside portable release');const home=resolve(app,'..');process.chdir(home);
if(!process.argv[2])throw Error('Pass path to NEW extracted CourseStudio folder');if(existsSync('.env'))loadEnvFile('.env');
const c=loadConfig(),nextHome=resolve(process.argv[2]),next=join(nextHome,'app'),pkg=JSON.parse(await readFile(join(next,'package.json'),'utf8'));
if(pkg.name!=='course-studio'||next===app)throw Error('Select another Course Studio release');
if(c.dbEngine==='sqlite'){console.log(await applyOfflineUpdate(nextHome,home));process.exit(0);}
for(const name of ['app.next','app.previous','mysql.next','mysql.previous'])if(existsSync(join(home,name)))throw Error('Preserve existing '+name+' elsewhere first');
if(!process.env.MYSQL_DATABASE)throw Error('For SQLite 1.1.x, use Import existing installation.cmd in the NEW portable folder. The old installation is unchanged.');
const stop=await startLocalMysql(c);let db;try{db=await openStore(c);console.log('Backup: '+await createBackup(c,{db}));}finally{await db?.close();await stop();}
await cp(next,join(home,'app.next'),{recursive:true,filter:p=>!['node_modules','.git','data','backups','.env'].includes(basename(p))});
const updateMysql=c.mysqlMode==='local';if(updateMysql){if(!existsSync(join(nextHome,'mysql/bin/mysqld.exe')))throw Error('New release is missing MySQL runtime');await cp(join(nextHome,'mysql'),join(home,'mysql.next'),{recursive:true});}
let movedApp=false,movedMysql=false;
try{await rename(app,join(home,'app.previous'));movedApp=true;if(updateMysql){await rename(join(home,'mysql'),join(home,'mysql.previous'));movedMysql=true;await rename(join(home,'mysql.next'),join(home,'mysql'));}await rename(join(home,'app.next'),app);}
catch(e){if(movedMysql&&!existsSync(join(home,'mysql')))await rename(join(home,'mysql.previous'),join(home,'mysql'));if(movedApp&&!existsSync(app))await rename(join(home,'app.previous'),app);throw e;}
console.log('Updated to '+pkg.version+'. MySQL data, media and .env preserved. Start Course Studio again.');
