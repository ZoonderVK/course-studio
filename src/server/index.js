import {loadConfig} from './config.js';
import {createApp} from './app.js';
const c=loadConfig(),args=process.argv;
for(const [flag,key]of [['--host','host'],['--port','port']]){const i=args.indexOf(flag);if(i>=0)c[key]=key==='port'?Number(args[i+1]):args[i+1];}
const {server}=createApp({config:c});server.listen(c.port,c.host,()=>console.log(`Course Studio: http://${c.host}:${c.port}`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
