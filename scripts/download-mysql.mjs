import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {fileDigest} from '../src/server/database-transfer.js';
export const mysqlDistribution={version:'9.7.4',url:'https://cdn.mysql.com/Downloads/MySQL-9.7/mysql-9.7.4-winx64.zip',sha256:'641bdaf01004927194c561b956f14f915a3166c9b0f9b1b5464ae63152bf4b96'};
export async function downloadMysql(target){
 if(process.platform!=='win32')throw Error('This helper prepares the official Windows distribution. Use MySQL 9.7 LTS packages or Compose on Linux/macOS.');
 target=resolve(target);const receipt=join(target,'course-studio-distribution.json');
 if(existsSync(receipt)){const old=JSON.parse(await readFile(receipt,'utf8'));if(old.sha256===mysqlDistribution.sha256&&existsSync(join(target,'bin/mysqld.exe')))return target;throw Error('Unexpected MySQL distribution in target');}
 if(existsSync(target))throw Error('Download target already exists');
 const dir=dirname(target),archive=join(dir,'mysql-'+mysqlDistribution.version+'-winx64.zip');await mkdir(dir,{recursive:true});
 if(!existsSync(archive)|| (await fileDigest(archive)).sha256!==mysqlDistribution.sha256)execFileSync('curl.exe',['--fail','--location','--retry','3','--silent','--show-error','--output',archive,mysqlDistribution.url],{stdio:'inherit'});
 if((await fileDigest(archive)).sha256!==mysqlDistribution.sha256)throw Error('Official MySQL archive checksum mismatch');
 execFileSync('powershell.exe',['-NoProfile','-Command',"Expand-Archive -LiteralPath '"+archive.replaceAll("'","''")+"' -DestinationPath '"+dir.replaceAll("'","''")+"'"],{stdio:'inherit'});
 await rename(join(dir,'mysql-'+mysqlDistribution.version+'-winx64'),target);await writeFile(receipt,JSON.stringify(mysqlDistribution,null,2));return target;
}
if(resolve(process.argv[1]||'')===fileURLToPath(import.meta.url))console.log(await downloadMysql(process.argv[2]||'releases/mysql-runtime'));
