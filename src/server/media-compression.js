import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {open,stat,unlink} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {randomUUID} from 'node:crypto';

const bundled=join(dirname(process.execPath),'ffmpeg.exe');
const binary=process.platform==='win32'&&existsSync(bundled)?bundled:'ffmpeg';
const profiles={
 light:{crf:18,jpeg:2,webp:94},
 medium:{crf:22,jpeg:4,webp:86},
 strong:{crf:27,jpeg:7,webp:75},
};
export const compressionLevels=Object.keys(profiles);
const formats={
 'image/png':['png_pipe','png'],
 'image/jpeg':['jpeg_pipe','jpg'],
 'image/webp':['webp_pipe','webp'],
 'video/mp4':['mov','mp4'],
};

function run(args,signal){
 return new Promise((resolve,reject)=>{
  const child=spawn(binary,args,{stdio:'ignore',windowsHide:true,signal,timeout:30*60*1000});
  let failure;
  child.once('error',error=>{failure=error;});
  child.once('close',code=>code===0&&!failure?resolve():reject(failure||Error('FFmpeg failed')));
 });
}

let available;
export function compressionAvailable(){
 return available??=run(['-version']).then(()=>true,()=>false);
}

// Skip animated PNG/WebP and high-bit-depth PNG. Never flatten an animation to frame one.
async function safeStill(path,mime){
 if(mime==='image/jpeg')return true;
 const file=await open(path,'r');
 try{
  const header=Buffer.alloc(32);
  await file.read(header,0,header.length,0);
  if(mime==='image/webp')return header.toString('ascii',12,16)!=='VP8X'||!(header[20]&2);
  if(header[24]>8)return false;
  const chunk=Buffer.alloc(8);
  let offset=8;
  for(let i=0;i<1024;i++){
   if((await file.read(chunk,0,8,offset)).bytesRead!==8)return false;
   const name=chunk.toString('ascii',4);
   if(name==='acTL')return false;
   if(name==='IDAT')return true;
   offset+=12+chunk.readUInt32BE();
  }
  return false;
 }finally{await file.close();}
}

function encodeOptions(mime,level){
 const profile=profiles[level];
 const video=mime==='video/mp4';
 const args=['-map','0:v:0','-threads','2'];
 if(level==='strong'){
  const cap=video?1280:1600;
  args.push('-vf',`scale=w='min(${cap},iw)':h='min(${cap},ih)':force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos`);
 }
 if(video)return [...args,'-map','0:a?','-c:a','copy','-c:v','libx264','-preset','veryfast','-crf',String(profile.crf),'-pix_fmt','yuv420p','-movflags','+faststart'];
 args.push('-frames:v','1','-update','1','-f','image2');
 if(mime==='image/png')return [...args,'-c:v','png','-compression_level','9','-pred','mixed'];
 if(mime==='image/jpeg')return [...args,'-c:v','mjpeg','-q:v',String(profile.jpeg)];
 return [...args,'-c:v','libwebp','-quality',String(profile.webp)];
}

export async function* compressEntry(entry,asset,level,tempDir,progress,signal){
 const format=formats[asset.mime];
 const original=Number(asset.size);
 progress.before+=original;
 let candidate;
 let result=entry;
 try{
  if(format&&(asset.mime==='video/mp4'||await safeStill(entry.path,asset.mime))){
   candidate=join(tempDir,randomUUID()+'.'+format[1]);
   try{
    // Force the expected demuxer so an uploaded file cannot select a playlist or network protocol.
    await run(['-nostdin','-v','error','-xerror','-max_alloc','268435456','-filter_threads','2',
     '-protocol_whitelist','file','-threads','2','-f',format[0],'-i',entry.path,
     ...encodeOptions(asset.mime,level),candidate],signal);
    const {size}=await stat(candidate);
    if(size>0&&size<original){
     result={...entry,path:candidate};
     progress.saved+=original-size;
    }
   }catch{
    signal.throwIfAborted();
    progress.failed++;
   }
  }
  signal.throwIfAborted();
  yield result;
  progress.done++;
 }finally{
  if(candidate)await unlink(candidate).catch(()=>{});
 }
}
