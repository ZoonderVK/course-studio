import {loadConfig} from './config.js';
import {startStudio} from './bootstrap.js';
const c=loadConfig(),args=process.argv;
for(const [flag,key]of [['--host','host'],['--port','port']]){const i=args.indexOf(flag);if(i>=0)c[key]=key==='port'?Number(args[i+1]):args[i+1];}
try{const app=await startStudio(c),{server}=app;server.listen(c.port,c.host,()=>console.log(`Course Studio: http://${c.host}:${c.port}`));
 const stop=()=>server.close(()=>{app.stopDatabase().then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1);});});
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,stop);
 server.once('error',async e=>{console.error(e.message);await app.stopDatabase();process.exitCode=1;});
}catch(e){console.error(e.message);process.exitCode=1;}
