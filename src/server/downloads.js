import {compressEntry,compressionAvailable,compressionLevels} from './media-compression.js';
import {validateDelivery,issueDeliveryDownload} from './public-read.js';
import {courseMediaEntries} from '../domain/course.js';
import {createReadStream} from 'node:fs';
import {open,unlink,stat} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {writeZipFile} from './zip-file.js';
import {coursePackageEntries,packageFilename} from '../../public/export-package.js';
import {deliveryResources} from '../domain/package-resources.js';
const error=(status,message)=>Object.assign(Error(message),{status});
export function createDownloads(db,media,config){let active=0;const row=async(id,courseId)=>{const a=(await db.get('SELECT * FROM assets WHERE id=? AND course_id=?',id,courseId));if(!a)throw error(409,'Материал не найден');return a;};
 async function prepare(builder,{method='GET',headers={},filename,type,maxBytes}){if(active>=config.maxExports)throw error(429,'Сборщики заняты. Повторите позже.');active++;const path=join(config.tempDir,randomUUID()+'.export');try{await builder(path);const size=(await stat(path)).size;if(size>maxBytes)throw error(413,'Превышен лимит экспорта');const h={...headers,'Content-Type':type,'Content-Length':String(size),'Content-Disposition':'attachment; filename="'+filename+'"','Cache-Control':'no-store'};if(method==='HEAD'){await unlink(path);return new Response(null,{headers:h});}const input=createReadStream(path);input.once('close',()=>{void unlink(path).catch(()=>{});});return new Response(Readable.toWeb(input),{headers:h});}catch(e){await unlink(path).catch(()=>{});throw e;}finally{active--;}}
 const jobs=new Map();
 const limitFor=format=>format==='html'?config.limits.htmlBytes:config.limits.scormBytes;

 async function* entries(doc,format,job){
  for await(const entry of coursePackageEntries(doc,{resources:deliveryResources,format})){
   job?.controller.signal.throwIfAborted();
   if(!entry.assetId){yield entry;continue;}
   const asset=await row(entry.assetId,doc.id);
   const file={name:entry.name,path:media.path(asset.storage_key)};
   if(job)yield* compressEntry(file,asset,job.level,config.tempDir,job.progress,job.controller.signal);
   else yield file;
  }
 }

 async function delivery(doc,format,options={}){
  const filename=packageFilename(doc,format);
  if(options.preparedId){
   const job=jobs.get(options.preparedId);
   if(!job?.ticket||job.courseId!==doc.id||job.format!==format)throw error(410,'Подготовьте пакет повторно.');
   const headers={...options.headers,'Content-Type':'application/zip','Content-Length':String(job.progress.size),
    'Content-Disposition':'attachment; filename="'+filename+'"'};
   const body=options.method==='HEAD'?null:Readable.toWeb(createReadStream(job.path));
   return new Response(body,{headers});
  }
  const maxBytes=limitFor(format);
  return prepare(path=>writeZipFile(path,entries(doc,format),{maxBytes}),{...options,filename,type:'application/zip',maxBytes});
 }

 async function discard(job){
  jobs.delete(job.id);
  clearTimeout(job.timer);
  job.controller.abort();
  await job.work;
  await unlink(job.path).catch(()=>{});
 }

 function expire(job,delay){
  clearTimeout(job.timer);
  job.timer=setTimeout(()=>void discard(job),delay);
  job.timer.unref();
 }

 async function packageLink(course,body,userId){
  const run=(sql,...args)=>db.run(sql,...args);
  if(body.jobId){
   const job=jobs.get(body.jobId);
   if(!job||job.userId!==userId||job.courseId!==course.id)throw error(410,'Подготовьте пакет повторно.');
   if(body.cancel){await discard(job);return {cancelled:true};}
   if(course.revision!==job.revision){await discard(job);throw error(409,'Курс изменился. Повторите экспорт.');}
   if(job.failure)throw job.failure;
   return {jobId:job.id,...job.progress,...job.ticket};
  }
  const level=body.compression??'none';
  if(level==='none')return issueDeliveryDownload(course,body,{run});
  if(!compressionLevels.includes(level))throw error(422,'Выберите уровень сжатия.');
  const {doc,format}=validateDelivery(course,body);
  if(!await compressionAvailable())throw error(503,'Для сжатия нужен FFmpeg. Выберите «Без сжатия».');
  if(active>=config.maxExports||jobs.size>=config.maxExports*8)throw error(429,'Сборщики заняты. Повторите позже.');
  const assets=new Set(courseMediaEntries(doc).map(e=>e.holder[e.key]).filter(src=>src.startsWith('asset:')));
  const id=randomUUID();
  const job={id,userId,courseId:doc.id,revision:course.revision,level,format,
   path:join(config.tempDir,id+'.export'),controller:new AbortController(),
   progress:{total:assets.size,done:0,before:0,saved:0,failed:0}};
  jobs.set(id,job);
  active++;
  expire(job,60*60*1000);
  job.work=(async()=>{
   try{
    job.progress.size=await writeZipFile(job.path,entries(doc,format,job),{maxBytes:limitFor(format)});
    job.controller.signal.throwIfAborted();
    job.ticket=await issueDeliveryDownload(course,body,{run,preparedId:id});
    if(!job.controller.signal.aborted)expire(job,10*60*1000);
   }catch(cause){
    await unlink(job.path).catch(()=>{});
    job.failure=cause.status?cause:error(500,'Не удалось собрать пакет. Повторите экспорт.');
    if(!job.controller.signal.aborted)expire(job,60000);
   }finally{active--;}
  })();
  return {jobId:id,...job.progress};
 }

 async function source(doc,{format='json',...options}={}){const zip=format==='source-zip',maxBytes=zip?config.limits.sourceZipBytes:config.limits.jsonBytes;return prepare(async path=>{if(zip){const assets=[];await writeZipFile(path,(async function*(){for(const meta of doc.assets){const a=await row(meta.id,doc.id),name='media/'+a.id+'.'+({'image/png':'png','image/jpeg':'jpg','image/gif':'gif','image/webp':'webp','image/svg+xml':'svg','video/mp4':'mp4'}[a.mime]||a.name.match(/\.([a-z0-9]{1,12})$/i)?.[1]||'bin');assets.push({id:a.id,path:name,sha256:a.sha256});yield {name,path:media.path(a.storage_key)};}yield {name:'course.json',bytes:JSON.stringify({format:'course-studio',version:1,course:doc,assets})};})(),{maxBytes});return;}
 const file=await open(path,'wx',0o600);let size=0;async function write(value){const b=Buffer.from(value);size+=b.length;if(size>maxBytes)throw error(413,'JSON превышает '+maxBytes/1048576+' МБ. Используйте ZIP-исходник.');let n=0;while(n<b.length)n+=(await file.write(b,n,b.length-n)).bytesWritten;}
 try{await write('{"format":"course-studio","version":1,"course":'+JSON.stringify(doc)+',"assets":[');let first=true;for(const meta of doc.assets){const a=await row(meta.id,doc.id);await write((first?'':',')+JSON.stringify({id:a.id,sha256:a.sha256}).slice(0,-1)+',"base64":"');first=false;let tail=Buffer.alloc(0);for await(const chunk of createReadStream(media.path(a.storage_key),{highWaterMark:65535})){const b=tail.length?Buffer.concat([tail,chunk]):chunk,n=b.length-b.length%3;await write(b.subarray(0,n).toString('base64'));tail=b.subarray(n);}if(tail.length)await write(tail.toString('base64'));await write('"}');}await write(']}');await file.sync();}finally{await file.close();}},{...options,filename:'course-'+doc.id+(zip?'-source.zip':'.json'),type:zip?'application/zip':'application/json; charset=utf-8',maxBytes});}
 return {delivery,source,packageLink,close:()=>Promise.all([...jobs.values()].map(discard))};}
