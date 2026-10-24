import {resolve,join,basename} from 'node:path';
import {readFile,cp,rename} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {loadEnvFile} from 'node:process';
import {loadConfig} from '../src/server/config.js';
import {assertStopped} from '../src/server/process-lock.js';
import {createBackup} from './backup.mjs';
const app=resolve(import.meta.dirname,'..');if(basename(app)!=='app')throw Error('Use updater inside portable release');const home=resolve(app,'..');process.chdir(home);if(!process.argv[2])throw Error('Pass path to NEW extracted CourseStudio folder');if(existsSync('.env'))loadEnvFile('.env');const c=loadConfig();assertStopped(c.dbFile);const next=resolve(process.argv[2],'app'),pkg=JSON.parse(await readFile(join(next,'package.json'),'utf8'));if(pkg.name!=='course-studio'||next===app)throw Error('Select another Course Studio release');if(existsSync(join(home,'app.next'))||existsSync(join(home,'app.previous')))throw Error('Preserve existing app.previous/app.next elsewhere first');if(existsSync(c.dbFile))console.log('Backup: '+await createBackup(c));await cp(next,join(home,'app.next'),{recursive:true,filter:p=>!['node_modules','.git','data','backups','.env'].includes(basename(p))});await rename(app,join(home,'app.previous'));try{await rename(join(home,'app.next'),app);}catch(e){await rename(join(home,'app.previous'),app);throw e;}console.log('Updated to '+pkg.version+'. Data and .env preserved. Start Course Studio again.');
