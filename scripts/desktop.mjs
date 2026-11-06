import {resolve,join,basename} from 'node:path';
import {existsSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
import {loadEnvFile} from 'node:process';
const app=resolve(import.meta.dirname,'..'),home=basename(app)==='app'?resolve(app,'..'):app;process.chdir(home);{const r=spawnSync(process.execPath,[join(app,'scripts/init.mjs'),...(existsSync(join(home,'mysql/bin/mysqld.exe'))?['--local']:[])],{stdio:'inherit'});if(r.status)process.exit(r.status);}loadEnvFile('.env');
const {loadConfig}=await import('../src/server/config.js'),c=loadConfig(),url='http://127.0.0.1:'+c.port;
const open=()=>{if(process.env.NO_BROWSER==='true')return;const [command,args]=process.platform==='win32'?['cmd',['/c','start','',url]]:process.platform==='darwin'?['open',[url]]:['xdg-open',[url]];const child=spawn(command,args,{stdio:'ignore',detached:true});child.on('error',()=>console.log('Open '+url));child.unref();};
try{const r=await fetch(url+'/api/health',{signal:AbortSignal.timeout(1000)});if(r.ok){open();process.exit(0);}}catch{}
const {startStudio}=await import('../src/server/bootstrap.js'),running=await startStudio(c),{server}=running;server.listen(c.port,c.host,()=>{console.log(url+'\nKeep this window open. Ctrl+C stops the server.');open();});for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>running.stopDatabase().then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1);})));
