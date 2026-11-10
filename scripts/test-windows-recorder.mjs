import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
if(process.platform!=='win32')throw Error('Native capture verification requires an interactive Windows desktop');
const folder=await mkdtemp(join(tmpdir(),'course-recorder-test-'));
try{
 const child=spawn(resolve('public/recorder/course-studio-recorder.exe'),['--self-test',folder],{stdio:'inherit'});
 const timer=setTimeout(()=>child.kill(),45000);
 const code=await new Promise((done,reject)=>{child.once('error',reject);child.once('exit',done);}).finally(()=>clearTimeout(timer));
 const result=await readFile(join(folder,'result.txt'),'utf8').catch(()=>'(no result; runner may not have an interactive desktop)');
 if(code!==0||!result.startsWith('PASS:'))throw Error('Windows recorder failed: '+result);
 console.log(result);
}finally{await rm(folder,{recursive:true,force:true});}
