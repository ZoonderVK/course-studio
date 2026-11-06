import {resolve,basename} from 'node:path';
import {applyOfflineUpdate} from './apply-offline-update.mjs';
const app=resolve(import.meta.dirname,'..');if(basename(app)!=='app')throw Error('Use updater inside portable release');
if(!process.argv[2])throw Error('Pass path to NEW extracted CourseStudio folder');
try{const result=await applyOfflineUpdate(resolve(process.argv[2]),resolve(app,'..'));console.log('Updated to '+result.version+'\nBackup: '+result.backup);}catch(e){console.error(e.message);process.exitCode=1;}
