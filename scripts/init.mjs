import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
if(!existsSync('.env')){writeFileSync('.env',readFileSync(new URL('../.env.example',import.meta.url),'utf8').replace(/^SETUP_TOKEN=$/m,'SETUP_TOKEN='+randomBytes(24).toString('hex')),{mode:0o600});console.log('Created .env. Use SETUP_TOKEN once to create administrator.');}else console.log('.env preserved.');
