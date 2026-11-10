import {mkdtemp,readFile,rm,stat,open} from 'node:fs/promises';
import {createReadStream,createWriteStream,mkdirSync,openSync,writeSync,closeSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {Transform,Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {newSimulationSlide} from '../../public/simulation-model.js';
import {Unzip,UnzipInflate} from '../../public/vendor/fflate.js';
import {validRecordingManifest,recordingSlides} from '../../public/simulation-recording-model.js';
import {validateCourse} from '../../public/core.js';
import {saveCourse,courseAccess} from './store.js';
import {syncTrainerLinks} from './trainer-links.js';
const fail=(status,message)=>Object.assign(Error(message),{status});
export async function importRecording(req,{db,config,media,user,row,revision,onCommit=async()=>{},addAsset,quota,materialMatches}){
 if(!row?.canEdit)throw fail(403,'Нет доступа к симуляции');const original=JSON.parse(row.document);
 if(original.kind!=='software-simulation'||!Number.isSafeInteger(revision)||revision!==row.revision)throw fail(revision!==row.revision?409:422,'Симуляция изменилась. Сохраните запись ZIP и загрузите её снова.');
 if(req.headers['content-type']?.split(';')[0]!=='application/zip')throw fail(415,'Нужен ZIP записи Course Studio');
 const limit=config.limits.sourceZipBytes;if(Number(req.headers['content-length']||0)>limit)throw fail(413,'Запись превышает лимит ZIP');
 const dir=await mkdtemp(join(config.tempDir,'recording-')),input=join(dir,'input.zip'),files=new Map();
 try{
  let size=0;await pipeline(Readable.from(req.iterator({destroyOnReturn:false})),new Transform({transform(bytes,_,done){size+=bytes.length;done(size>limit?fail(413,'Запись превышает лимит ZIP'):null,bytes);}}),createWriteStream(input,{flags:'wx',mode:0o600}));
  const names=new Set(),fds=new Set();let issue=null,total=0;
  const unzip=new Unzip(file=>{const name=file.name;if(names.size>=Math.min(502,config.limits.sourceFileCount)||names.has(name)||!(['recording.json','frames/'].includes(name)||/^frames\/[0-9]{4,6}\.png$/.test(name))){issue=fail(422,'Недопустимый путь или повтор в записи ZIP');return;}names.add(name);if(name==='frames/')return;const path=join(dir,name);mkdirSync(dirname(path),{recursive:true});const fd=openSync(path,'wx',0o600);fds.add(fd);let bytes=0;file.ondata=(error,chunk,final)=>{if(error){issue=fail(422,'Повреждена запись ZIP');return;}if(issue)return;bytes+=chunk.length;total+=chunk.length;if(total>limit||bytes>(name==='recording.json'?2097152:config.limits.imageBytes)){issue=fail(413,'Распакованная запись превышает лимит');return;}let n=0;while(n<chunk.length)n+=writeSync(fd,chunk,n,chunk.length-n);if(final){closeSync(fd);fds.delete(fd);files.set(name,path);}};file.start();});unzip.register(UnzipInflate);
  try{for await(const chunk of createReadStream(input,{highWaterMark:16384})){unzip.push(chunk);if(issue)throw issue;}unzip.push(new Uint8Array(),true);if(issue)throw issue;if(fds.size)throw fail(422,'Незавершённая запись ZIP');}finally{for(const fd of fds)closeSync(fd);}
  if(!files.has('recording.json'))throw fail(422,'В ZIP отсутствует recording.json');const manifest=JSON.parse((await readFile(files.get('recording.json'),'utf8')).replace(/^\uFEFF/,''));if(!validRecordingManifest(manifest)||files.size!==manifest.frames.length+1)throw fail(422,'Проверьте описание записи');
  const content=original.chapters[0].blocks[0].content,blank=content.slides.length===1&&isDeepStrictEqual({...content.slides[0],id:null},{...newSimulationSlide(),id:null});
  if(content.slides.length+manifest.frames.length-(blank?1:0)>500)throw fail(422,'В симуляции не больше 500 слайдов');
  const stored=[],ids=new Map();let incoming=0;
  for(const f of manifest.frames){const path=files.get(f.file);if(!path)throw fail(422,'Не найден скриншот записи');const fd=await open(path,'r'),head=Buffer.alloc(33);try{await fd.read(head,0,33,0);}finally{await fd.close();}if(head.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||head.subarray(12,16).toString()!=='IHDR'||head.readUInt32BE(16)!==f.width||head.readUInt32BE(20)!==f.height||(await stat(path)).size<45)throw fail(422,'Размеры скриншота не совпадают с записью');
   const value=await media.receive(createReadStream(path),config.limits.imageBytes,'image/png',(head,info)=>materialMatches('image/png',head,info));if(value.sha256!==f.sha256)throw fail(422,'Нарушена целостность скриншота');const id=randomUUID();ids.set(f.id,id);stored.push({id,name:'Запись — '+(stored.length+1)+'.png',mime:'image/png',...value});incoming+=value.size;
  }
  await quota(row.id,incoming);const doc=structuredClone(original),c=doc.chapters[0].blocks[0].content,slides=recordingSlides(manifest,c.mode,ids,{offset:blank?0:c.slides.length});if(blank)c.slides=[];c.slides.push(...slides);doc.assets.push(...stored.map(({id,name,mime})=>({id,name,mime})));const errors=validateCourse(doc);if(errors.length)throw Object.assign(fail(422,'Не удалось добавить запись'),{details:errors});
  const saved=await saveCourse(db,row,doc,revision,user.id,async()=>{const fresh=await courseAccess(db,row.id,user);if(!fresh?.canEdit)throw fail(403,'Доступ к симуляции изменился');await quota(row.id,incoming);for(const asset of stored)await addAsset(asset,asset.id,row.id);await syncTrainerLinks(db,doc,revision+1,user.id,{addAsset,quota});await onCommit({courseId:row.id,revision:revision+1,firstSlideId:slides[0].id,added:slides.length});});
  if(!saved)throw fail(409,'Симуляция уже изменена. Запись сохранена локально — загрузите ZIP снова.');return {...saved,courseId:row.id,firstSlideId:slides[0].id,added:slides.length};
 }catch(error){if(!req.complete)req.resume();if(error instanceof SyntaxError||!error.status&&/zip|unexpected|invalid/i.test(error.message))throw fail(422,'Повреждена запись ZIP');throw error;}finally{await rm(dir,{recursive:true,force:true});}
}
