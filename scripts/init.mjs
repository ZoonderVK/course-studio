import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
const local=process.argv.includes('--local'),secret=()=>randomBytes(32).toString('hex');
const defaults=readFileSync(new URL('../.env.example',import.meta.url),'utf8').replace(/^SETUP_TOKEN=$/m,'SETUP_TOKEN='+secret()).replace(/^MYSQL_PASSWORD=$/m,'MYSQL_PASSWORD='+secret()).replace(/^MYSQL_ROOT_PASSWORD=$/m,'MYSQL_ROOT_PASSWORD='+secret()).replace(/^MYSQL_MODE=external$/m,'MYSQL_MODE='+(local?'local':'external')).replace(/^MYSQL_PORT=3306$/m,'MYSQL_PORT='+(local?'3307':'3306'));
if(!existsSync('.env')){writeFileSync('.env',defaults,{mode:0o600});console.log('Created .env. Use SETUP_TOKEN once to create administrator.');}
else {let current=readFileSync('.env','utf8'),added=0;for(const line of defaults.split('\n')){const key=line.match(/^(MYSQL_[A-Z_]+)=/);if(key&&!new RegExp('^'+key[1]+'=','m').test(current)){current+='\n'+line;added++;}}if(added){writeFileSync('.env',current.trimEnd()+'\n',{mode:0o600});console.log('Preserved .env; added MySQL settings. Existing SQLite data is unchanged.');}else console.log('.env preserved.');}
