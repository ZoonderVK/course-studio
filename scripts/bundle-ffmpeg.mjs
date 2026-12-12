import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {cp,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export async function bundleFFmpeg(runtime){
 const build='ffmpeg-9.1-essentials_build';
 const url='https://github.com/GyanD/codexffmpeg/releases/download/9.1/'+build+'.zip';
 const expected='b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd';
 const temp=await mkdtemp(join(tmpdir(),'studio-ffmpeg-'));
 try{
  const archive=join(temp,'ffmpeg.zip');
  execFileSync('curl.exe',['-fsSL','--retry','3','-o',archive,url],{stdio:'inherit'});
  const hash=createHash('sha256');
  for await(const chunk of createReadStream(archive))hash.update(chunk);
  if(hash.digest('hex')!==expected)throw Error('FFmpeg archive checksum mismatch');
  execFileSync('tar.exe',['-xf','ffmpeg.zip',build+'/bin/ffmpeg.exe',build+'/LICENSE',build+'/README.txt'],{cwd:temp});
  await cp(join(temp,build,'bin','ffmpeg.exe'),join(runtime,'ffmpeg.exe'));
  for(const file of ['LICENSE','README.txt'])await cp(join(temp,build,file),join(runtime,'FFmpeg-'+file));
 }finally{await rm(temp,{recursive:true,force:true});}
}
