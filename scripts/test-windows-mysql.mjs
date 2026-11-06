// Dedicated disposable CI server. Never reads application .env or user data.
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,readdir,rm,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import mysql from '../src/vendor/mysql2.cjs';
const bin=resolve(process.argv[2]||'releases/mysql-runtime/bin'),dir=await mkdtemp(join(tmpdir(),'studio-ci-mysql-')),data=join(dir,'data'),password='course-studio-ci-test-only',port=33317;
await mkdir(data);execFileSync(join(bin,'mysqld.exe'),['--no-defaults','--initialize-insecure','--basedir='+resolve(bin,'..'),'--datadir='+data,'--console'],{stdio:'inherit'});
const init=join(dir,'init.sql');await writeFile(init,"ALTER USER 'root'@'localhost' IDENTIFIED BY '"+password+"';\nCREATE USER 'root'@'127.0.0.1' IDENTIFIED BY '"+password+"';\nGRANT ALL PRIVILEGES ON *.* TO 'root'@'127.0.0.1' WITH GRANT OPTION;\n");
const server=spawn(join(bin,'mysqld.exe'),['--no-defaults','--basedir='+resolve(bin,'..'),'--datadir='+data,'--bind-address=127.0.0.1','--port='+port,'--mysqlx=0','--skip-name-resolve','--max-allowed-packet=67108864','--innodb-buffer-pool-size=134217728','--init-file='+init,'--console'],{stdio:'inherit',windowsHide:true});let exited=false;server.once('exit',()=>exited=true);
let conn;try{
 for(let n=0;n<240;n++){if(exited)throw Error('CI MySQL failed');try{conn=await mysql.createConnection({host:'127.0.0.1',port,user:'root',password,connectTimeout:500});break;}catch{await new Promise(r=>setTimeout(r,250));}}
 if(!conn)throw Error('CI MySQL timed out');console.log('Testing against MySQL '+(await conn.query('SELECT VERSION() AS version'))[0][0].version);
 const files=(await readdir('tests')).filter(f=>/\.test\.(m?js)$/.test(f)).map(f=>'tests/'+f),child=spawn(process.execPath,['--test',...files],{stdio:'inherit',env:{...process.env,TEST_MYSQL_URL:'mysql://root:'+password+'@127.0.0.1:'+port,TEST_MYSQL_BIN:bin}});
 process.exitCode=await new Promise((yes,no)=>{child.once('error',no);child.once('exit',yes);});
}finally{
 if(conn){await conn.query('SHUTDOWN').catch(()=>{});await conn.end().catch(()=>{});}for(let n=0;n<200&&!exited;n++)await new Promise(r=>setTimeout(r,100));
 if(!exited)throw Error('CI MySQL did not stop');await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
