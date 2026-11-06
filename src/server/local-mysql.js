import {spawn} from 'node:child_process';
import {existsSync,openSync,closeSync} from 'node:fs';
import {mkdir,readFile,writeFile,readdir,unlink} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {randomBytes} from 'node:crypto';
import mysql from '../vendor/mysql2.cjs';
import {databaseLeaseName,maintenanceLeaseName} from './store.js';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function shutdownLocal(c){
 let conn;try{
  const m=c.mysql;conn=await mysql.createConnection({host:m.host,port:m.port,user:m.user,password:m.password,database:m.database,connectTimeout:1000});
  // An online backup must never shut down a server used by an author or GC.
  for(const name of [databaseLeaseName(m.database),maintenanceLeaseName(m.database)]){const [rows]=await conn.execute('SELECT GET_LOCK(?,0) AS acquired',[name]);if(rows[0].acquired!==1)return false;}
  await conn.query('SHUTDOWN').catch(e=>{if(!['PROTOCOL_CONNECTION_LOST','ECONNRESET'].includes(e.code))throw e;});
 }catch(e){if(e.code==='ECONNREFUSED')return true;throw Error('Could not stop local MySQL cleanly. Check its log.');}finally{await conn?.end().catch(()=>{});}
 for(let n=0;n<200;n++){if(!existsSync(join(c.mysqlDataDir,'mysqld.pid')))return true;await pause(100);}throw Error('Local MySQL is still shutting down; wait before moving its data.');
}
export async function startLocalMysql(c,{binDir,log=console.log}={}){
 if(c.dbEngine==='sqlite'||c.mysqlMode!=='local')return async()=>{};
 const m=c.mysql;if(m.host!=='127.0.0.1'||m.ssl||!/^[A-Za-z0-9_]{1,32}$/.test(m.user)||m.user==='root'||m.password.length<24)throw Error('Local MySQL requires 127.0.0.1, a dedicated user and MYSQL_PASSWORD of at least 24 characters. Run npm run init.');
 const bin=c.mysqlBin||binDir||resolve(import.meta.dirname,'../../../mysql/bin'),exe=join(bin,process.platform==='win32'?'mysqld.exe':'mysqld');
 if(!existsSync(exe))throw Error('Local MySQL binary not found. Use the Windows portable distribution, set MYSQL_BIN, or configure MYSQL_MODE=external.');
 const data=c.mysqlDataDir,stateFile=join(data,'course-studio-local.json');await mkdir(data,{recursive:true,mode:0o700});let state;
 if(existsSync(stateFile)){state=JSON.parse(await readFile(stateFile,'utf8'));if(state.format!=='course-studio-local-mysql'||state.version!==1)throw Error('Unknown local MySQL data directory');}
 else {if((await readdir(data)).length)throw Error('Local MySQL data directory is not empty and is not owned by Course Studio. Nothing was changed.');state={format:'course-studio-local-mysql',version:1,ready:false};await writeFile(stateFile,JSON.stringify(state),{mode:0o600});}
 const connect=()=>mysql.createConnection({host:m.host,port:m.port,user:m.user,password:m.password,database:m.database,connectTimeout:1000,charset:'utf8mb4'});
 try{const conn=await connect();const [rows]=await conn.query('SELECT @@server_uuid AS uuid');await conn.end();if(state.ready&&state.uuid===rows[0].uuid)return ()=>shutdownLocal(c);throw Error('Configured MySQL port is already used by another database.');}catch(e){if(!['ECONNREFUSED','ETIMEDOUT'].includes(e.code))throw Error('Local MySQL port or credentials do not match this installation. No database was changed.');}
 const base=dirname(bin),logFile=join(data,'course-studio-mysql.log'),datadir=join(data,'database');
 async function initialize(){
  if(existsSync(join(datadir,'mysql')))return;
  await mkdir(datadir,{recursive:true,mode:0o700});
  log('Preparing local MySQL. Existing SQLite courses are preserved.');
  const out=openSync(logFile,'a',0o600),child=spawn(exe,['--no-defaults','--initialize-insecure','--basedir='+base,'--datadir='+datadir,'--console'],{stdio:['ignore',out,out],windowsHide:true});
  try{await new Promise((yes,no)=>{child.once('error',no);child.once('exit',code=>code===0?yes():no(Error('MySQL initialization failed ('+code+'). See '+logFile+'. On Windows install Microsoft Visual C++ 2019–2022 x64 runtime.')));});}finally{closeSync(out);}
 }
 await initialize();const initFile=join(data,'course-studio-init.sql');
 if(!state.ready){const rootPassword=randomBytes(32).toString('hex'),user=mysql.escape(m.user)+"@'127.0.0.1'",database='`'+m.database+'`';
  const grantDatabase='`'+m.database.replaceAll('_','\\_')+'`';
  const sql=["ALTER USER 'root'@'localhost' IDENTIFIED BY "+mysql.escape(rootPassword),`CREATE DATABASE IF NOT EXISTS ${database} CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin`,`CREATE USER IF NOT EXISTS ${user} IDENTIFIED BY ${mysql.escape(m.password)}`,`ALTER USER ${user} IDENTIFIED BY ${mysql.escape(m.password)}`,`GRANT ALL PRIVILEGES ON ${grantDatabase}.* TO ${user}`,`GRANT SHUTDOWN ON *.* TO ${user}`].map(s=>s+';').join('\n');await writeFile(initFile,sql,{mode:0o600});
 }
 const out=openSync(logFile,'a',0o600),args=['--no-defaults','--basedir='+base,'--datadir='+datadir,'--pid-file='+join(data,'mysqld.pid'),'--port='+m.port,'--bind-address=127.0.0.1','--mysqlx=0','--skip-name-resolve','--local-infile=0','--secure-file-priv=NULL','--max-allowed-packet='+Math.max(67108864,c.limits.jsonBytes+1048576),'--innodb-buffer-pool-size=134217728','--console',...(!state.ready?['--init-file='+initFile]:[])];
 const child=spawn(exe,args,{stdio:['ignore',out,out],windowsHide:true});let failure=null,exited=false;
 child.once('error',e=>{failure=e;exited=true;});child.once('exit',code=>{exited=true;failure||=Error('Local MySQL stopped ('+code+'). See '+logFile);});child.once('close',()=>closeSync(out));
 const stop=async()=>{if(exited)return;if(!await shutdownLocal(c))return;for(let i=0;i<200&&!exited;i++)await pause(100);if(!exited)throw Error('Local MySQL is still shutting down; wait before moving its data.');};
 try{
  log('Starting local MySQL…');for(let n=0;n<300;n++){if(failure)throw failure;try{const conn=await connect();const [rows]=await conn.query('SELECT @@server_uuid AS uuid');await conn.end();if(state.ready&&state.uuid!==rows[0].uuid)throw Error('Unexpected local MySQL identity');state={...state,ready:true,uuid:rows[0].uuid};await writeFile(stateFile,JSON.stringify(state),{mode:0o600});await unlink(initFile).catch(()=>{});return stop;}catch(e){if(!['ECONNREFUSED','ETIMEDOUT','ER_ACCESS_DENIED_ERROR','ER_BAD_DB_ERROR'].includes(e.code))throw e;}await pause(200);}
  throw Error('Local MySQL startup timed out. See '+logFile);
 }catch(e){await stop().catch(()=>{});throw e;}
}
