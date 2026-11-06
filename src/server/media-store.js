import {createHash,randomUUID} from 'node:crypto';
import {mkdirSync,existsSync,writeFileSync,renameSync,unlinkSync,createReadStream,createWriteStream,copyFileSync,openSync,fsyncSync,closeSync} from 'node:fs';
import {stat,rename,unlink,readFile,copyFile,open} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {Transform,Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {isStaticSvg} from './svg-image.js';
const error=(status,message)=>Object.assign(Error(message),{status});
function publishSync(tmp,target){try{renameSync(tmp,target);}catch(e){if(e.code!=='EXDEV')throw e;const stage=target+'.'+randomUUID()+'.part';try{copyFileSync(tmp,stage);const fd=openSync(stage,'r+');try{fsyncSync(fd);}finally{closeSync(fd);}renameSync(stage,target);}finally{if(existsSync(stage))unlinkSync(stage);}}}
async function publish(tmp,target){try{await rename(tmp,target);}catch(e){if(e.code!=='EXDEV')throw e;const stage=target+'.'+randomUUID()+'.part';try{await copyFile(tmp,stage);const f=await open(stage,'r+');try{await f.sync();}finally{await f.close();}await rename(stage,target);}finally{await unlink(stage).catch(()=>{});}}}

export function createMediaStore(db,config){
 const {mediaDir,tempDir}=config;mkdirSync(mediaDir,{recursive:true});mkdirSync(tempDir,{recursive:true});
 const path=key=>{if(!/^[a-f0-9]{2}\/[a-f0-9]{64}$/.test(key))throw Error('Invalid storage key');return join(mediaDir,key);};
 const keyFor=hash=>hash.slice(0,2)+'/'+hash;
 function putBuffer(bytes){const sha256=createHash('sha256').update(bytes).digest('hex'),storage_key=keyFor(sha256),target=path(storage_key);mkdirSync(dirname(target),{recursive:true});if(!existsSync(target)){const tmp=join(tempDir,randomUUID()+'.upload');try{writeFileSync(tmp,bytes,{mode:0o600,flush:true});publishSync(tmp,target);}finally{if(existsSync(tmp))unlinkSync(tmp);}}return {storage_key,sha256,size:bytes.length};}
 const clone=async(a,id,courseId)=>(await db.run('INSERT INTO assets(id,course_id,name,mime,storage_key,sha256,size) VALUES(?,?,?,?,?,?,?)',id,courseId,a.name,a.mime,a.storage_key,a.sha256,a.size));
 async function receive(source,limit,mime,check){
  const tmp=join(tempDir,randomUUID()+'.upload'),hash=createHash('sha256'),head=[];let size=0,headSize=0,hasAvc1=false,tail=Buffer.alloc(0);
  const meter=new Transform({transform(chunk,_,done){size+=chunk.length;if(size>limit)return done(error(413,'Файл превышает лимит '+limit/1048576+' МБ'));hash.update(chunk);hasAvc1=hasAvc1||Buffer.concat([tail,chunk]).includes(Buffer.from('avc1'));tail=chunk.subarray(Math.max(0,chunk.length-3));if(headSize<1048576){const b=chunk.subarray(0,1048576-headSize);head.push(b);headSize+=b.length;}done(null,chunk);}});
  try{await pipeline(Readable.from(source.iterator({destroyOnReturn:false})),meter,createWriteStream(tmp,{flags:'wx',mode:0o600,flush:true}));const valid=mime==='image/svg+xml'?isStaticSvg(await readFile(tmp)):check(Buffer.concat(head),{hasAvc1});if(!size||!valid)throw error(415,'Неподдерживаемый формат. Видео: MP4/H.264.');const sha256=hash.digest('hex'),storage_key=keyFor(sha256),target=path(storage_key);mkdirSync(dirname(target),{recursive:true});if(!existsSync(target))await publish(tmp,target);return {storage_key,sha256,size};}finally{await unlink(tmp).catch(()=>{});}
 }
 return {path,putBuffer,receive,clone,async readAsset(a){if(!existsSync(path(a.storage_key)))return null;return {body:Readable.toWeb(createReadStream(path(a.storage_key))),arrayBuffer:async()=>{const b=await readFile(path(a.storage_key));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}};}};
}
export async function serveMedia(req,res,a,store,headers={}){
 const info=await stat(store.path(a.storage_key)).catch(()=>null);if(!info||info.size!==a.size)throw error(404,'Файл не найден');const h={'Content-Type':a.mime,'Content-Length':String(info.size),'Accept-Ranges':'bytes',ETag:'"'+a.sha256+'"',...headers};let start=0,end=info.size-1,status=200;
 if(req.headers.range&&(!req.headers['if-range']||req.headers['if-range']===h.ETag)){const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(m&&(m[1]||m[2])){if(!m[1])start=Math.max(0,info.size-Number(m[2]));else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}}else start=Infinity;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=info.size){res.writeHead(416,{...h,'Content-Range':'bytes */'+info.size,'Content-Length':'0'});res.end();return;}status=206;h['Content-Range']=`bytes ${start}-${end}/${info.size}`;h['Content-Length']=String(end-start+1);}
 res.writeHead(status,h);if(req.method==='HEAD'){res.end();return;}await pipeline(createReadStream(store.path(a.storage_key),{start,end}),res);
}
// Restartable conversion for historical SQLite BLOB installations. Metadata is
// written only after the immutable file exists; the original BLOBs stay until all finish.
export async function migrateLegacyMedia(db,media){
 if(db.workspace||db.dialect!=='sqlite'||!await db.get("SELECT 1 FROM sqlite_master WHERE name='legacy_assets'"))return;
 for(const {id} of await db.all('SELECT id FROM legacy_assets')){if(await db.get('SELECT 1 FROM assets WHERE id=?',id))continue;const a=await db.get('SELECT * FROM legacy_assets WHERE id=?',id);await media.clone({...a,...media.putBuffer(a.bytes)},a.id,a.course_id);}
 await db.exec('DROP TABLE legacy_assets');
}
