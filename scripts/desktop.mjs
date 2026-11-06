import {resolve,join,basename} from 'node:path';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile,realpath} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {parseEnv} from 'node:util';
import {homedir,tmpdir} from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {loadConfig} from '../src/server/config.js';
import {startStudio} from '../src/server/bootstrap.js';

const app=resolve(import.meta.dirname,'..'),programHome=basename(app)==='app'?resolve(app,'..'):app,wi=process.argv.indexOf('--workspace'),home=wi>=0?resolve(process.argv[wi+1]):programHome;
function openBrowser(url){if(process.env.NO_BROWSER==='true')return;const [command,args]=process.platform==='win32'?['cmd',['/c','start','',url]]:process.platform==='darwin'?['open',[url]]:['xdg-open',[url]];const child=spawn(command,args,{stdio:'ignore',detached:true});child.on('error',()=>console.log('Откройте '+url));child.unref();}
async function main(){
 // An unavailable network folder must fail, never create a replacement library.
 const selected=await realpath(home);process.chdir(selected);
 const key=createHash('sha256').update(process.platform==='win32'?selected.toLowerCase():selected).digest('hex').slice(0,24),local=join(process.env.COURSE_STUDIO_LOCAL_HOME||process.env.LOCALAPPDATA||join(homedir(),'.local','share'),'CourseStudio'),profile=join(local,'author.json');await mkdir(local,{recursive:true});
 let previous={};if(existsSync('.env'))previous=parseEnv(await readFile('.env','utf8'));
 const legacy=loadConfig({DB_ENGINE:previous.MYSQL_DATABASE||previous.MYSQL_MODE?'mysql':'sqlite',...previous});legacy.dbFile=resolve(legacy.dbFile);legacy.explicitMysql=previous.DB_ENGINE==='mysql';
 const c=loadConfig({...previous,DB_ENGINE:'sqlite',STUDIO_MODE:'desktop',HOST:'127.0.0.1',APP_ORIGIN:'',WORKSPACE_DIR:selected,STUDIO_SERVER_NAME:'',TEMP_DIR:join(process.env.COURSE_STUDIO_LOCAL_HOME||tmpdir(),'CourseStudio','tmp'),MEDIA_DIR:join(selected,'media'),BACKUP_DIR:join(selected,'backups')});
 c.legacyConfig=legacy;c.authorProfileFile=profile;c.workspaceId=key;
 // Endpoint registry is private to this PC; an OS-selected port avoids clashes.
 const endpoint=join(local,'endpoint-'+key+'.json');let preferredPort=c.port;
 try{const old=JSON.parse(await readFile(endpoint,'utf8'));if(/^http:\/\/127\.0\.0\.1:\d+$/.test(old.url)){preferredPort=Number(new URL(old.url).port);const h=await fetch(old.url+'/api/health',{signal:AbortSignal.timeout(1000)});const health=await h.json();if(h.ok&&health.workspaceId===key&&health.desktopInstance===old.instance){console.log('COURSE_STUDIO_CLIENT '+old.url);openBrowser(old.url);return;}}}catch{}
 c.desktopInstance=randomUUID();const running=await startStudio(c),{server}=running;
 const listen=port=>new Promise((yes,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',()=>{server.off('error',no);yes();});});
 try{try{await listen(preferredPort);}catch(e){if(e.code!=='EADDRINUSE')throw e;await listen(0);}}catch(e){await running.stopDatabase();throw e;}const url='http://127.0.0.1:'+server.address().port;
 try{await writeFile(endpoint,JSON.stringify({url,instance:c.desktopInstance}),{mode:0o600});}catch(e){await new Promise(r=>server.close(r));await running.stopDatabase();throw e;}console.log('COURSE_STUDIO_READY '+url);openBrowser(url);
 let stopping=false;const shutdown=()=>{if(stopping)return;stopping=true;server.close(()=>running.stopDatabase().then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1);}));};
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,shutdown);process.stdin.setEncoding('utf8');process.stdin.on('data',text=>{if(text.trim()==='shutdown')shutdown();});process.stdin.once('end',shutdown);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
