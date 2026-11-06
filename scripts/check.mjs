import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
function walk(path){return readdirSync(path,{withFileTypes:true}).flatMap(d=>d.isDirectory()?walk(join(path,d.name)):[join(path,d.name)]);}
for(const file of ['src','public','scripts','tests'].flatMap(walk).filter(f=>/\.([cm]?js)$/.test(f))){const r=spawnSync(process.execPath,['--check',file],{stdio:'inherit'});if(r.status)process.exit(r.status);}
console.log('Синтаксис всех JS-модулей проверен.');
