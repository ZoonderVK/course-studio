import {trainerPackageErrors} from '../../public/trainer-import-model.js';
import {trainerStockSource} from './trainer-stock-source.js';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {createReadStream,createWriteStream,mkdirSync,openSync,writeSync,closeSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {Transform,Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {Unzip,UnzipInflate} from '../../public/vendor/fflate.js';
import {validateCourse,copyCourseDocument} from '../domain/course.js';
import {assetLimit} from './config.js';
import {transaction} from './store.js';
import {insertEmbeddedDialogue,prepareEmbeddedDialogue} from './trainer-links.js';
const error=(status,message)=>Object.assign(Error(message),{status});
export async function importSource(req,{db,config,media,user,materialMatches,trainerOnly=false}){
 const zip=req.headers['content-type']?.split(';')[0]==='application/zip',limit=zip?config.limits.sourceZipBytes:config.limits.jsonBytes;if(Number(req.headers['content-length']||0)>limit){req.resume();throw error(413,'Исходник превышает лимит');}const dir=await mkdtemp(join(config.tempDir,'import-')),input=join(dir,'input'),files=new Map();try{
 let size=0;await pipeline(Readable.from(req.iterator({destroyOnReturn:false})),new Transform({transform(b,_,done){size+=b.length;done(size>limit?error(413,'Исходник превышает лимит'):null,b);}}),createWriteStream(input,{flags:'wx',mode:0o600}));let source;
 if(zip){const names=new Set(),fds=new Set();let total=0,issue=null,count=0;const unzip=new Unzip(file=>{const name=file.name;if(++count>config.limits.sourceFileCount||names.has(name)||name.startsWith('/')||name.includes('\\')||name.split('/').some(p=>p==='.'||p==='..')||/[\x00-\x1f]/.test(name)||(!name.endsWith('/')&&name!=='course.json'&&!name.startsWith('media/'))){issue=error(422,'Недопустимый путь или повтор в ZIP');return;}names.add(name);if(name.endsWith('/'))return;const path=join(dir,'expanded',name);mkdirSync(dirname(path),{recursive:true});const fd=openSync(path,'wx',0o600);fds.add(fd);let bytes=0;file.ondata=(e,b,final)=>{if(e){issue=error(422,'Повреждён ZIP');return;}if(issue)return;bytes+=b.length;total+=b.length;if(total>limit||(name==='course.json'&&bytes>config.limits.jsonBytes)){issue=error(413,'Распакованный ZIP превышает лимит');return;}let n=0;while(n<b.length)n+=writeSync(fd,b,n,b.length-n);if(final){closeSync(fd);fds.delete(fd);files.set(name,path);}};file.start();});unzip.register(UnzipInflate);
 try{for await(const b of createReadStream(input,{highWaterMark:16384})){unzip.push(b);if(issue)throw issue;}unzip.push(new Uint8Array(),true);if(issue)throw issue;if(fds.size)throw error(422,'Незавершённый ZIP');}finally{for(const fd of fds)closeSync(fd);}if(!files.has('course.json'))throw error(422,'В ZIP нужен course.json');source=JSON.parse((await readFile(files.get('course.json'),'utf8')).replace(/^\uFEFF/,''));
 }else source=JSON.parse((await readFile(input,'utf8')).replace(/^\uFEFF/,''));
 if(source?.format!=='course-studio'||source.version!==1||!Array.isArray(source.assets))throw error(422,'Нужен исходник Course Studio');const errors=trainerOnly?trainerPackageErrors(source):validateCourse(source.course);if(errors.length)throw Object.assign(error(422,'Проверьте структуру курса'),{details:errors});const stored=new Map(),metas=new Map(source.course.assets.map(a=>[a.id,a]));let total=0;
 for(const item of source.assets){const meta=metas.get(item.id);if(!meta||stored.has(item.id))throw error(422,'Повтор или неизвестный материал');const max=assetLimit(meta.mime,config.limits);let value;if(item.stock!==undefined){
 const resource=trainerStockSource(item.stock);if(!resource||meta.mime!=='image/webp'||item.path!==undefined||item.base64!==undefined)throw error(422,'Неизвестный или неоднозначный материал встроенного каталога');
 if(resource.bytes>max)throw error(413,'Слишком большой '+meta.name);
 value=await media.receive(createReadStream(resource.path),max,meta.mime,(head,info)=>materialMatches(meta.mime,head,info));
 if(value.sha256!==resource.sha256||value.size!==resource.bytes)throw error(422,'Повреждён встроенный материал '+meta.name);
 }else if(zip&&typeof item.path==='string'){if(!item.path.startsWith('media/')||!files.has(item.path))throw error(422,'Нет файла '+meta.name);if((await stat(files.get(item.path))).size>max)throw error(413,'Слишком большой '+meta.name);value=await media.receive(createReadStream(files.get(item.path)),max,meta.mime,(head,info)=>materialMatches(meta.mime,head,info));}else if(typeof item.base64==='string'&&item.base64.length%4===0&&/^[A-Za-z0-9+/]*={0,2}$/.test(item.base64)){if(item.base64.length>Math.ceil(max/3)*4)throw error(413,'Слишком большой '+meta.name);const bytes=Buffer.from(item.base64,'base64');if(bytes.length>max||!materialMatches(meta.mime,bytes))throw error(415,'Неподдерживаемый '+meta.name);value=media.putBuffer(bytes);}else throw error(422,'Нет данных материала');if(item.sha256!==undefined&&item.sha256!==value.sha256)throw error(422,'Нарушена целостность '+meta.name);total+=value.size;if(config.limits.totalAssets&&total>config.limits.totalAssets)throw error(413,'Превышена квота');stored.set(item.id,{...meta,...value});}
 if(stored.size!==metas.size)throw error(422,'Нужны все материалы');
 const {course,assetMap}=copyCourseDocument(source.course);
 course.title=source.course.title;
 if(course.kind==='dialogue-trainer')course.chapters[0].blocks[0].content.title=source.course.chapters[0].blocks[0].content.title;
 if(source.course.exportSettings)course.exportSettings=structuredClone(source.course.exportSettings);
 const assets=new Map([...stored].map(([id,asset])=>[assetMap.get(id),asset]));
 const metadata=new Map(course.assets.map(asset=>[asset.id,asset]));
 const dialogues=(course.kind||'course')==='course'?course.chapters.flatMap(ch=>ch.blocks)
  .filter(block=>block.type==='dialogue-trainer').map(block=>prepareEmbeddedDialogue(course,block,metadata)):[];
 const at=new Date().toISOString();
 await transaction(db,async()=>{
  await db.run('INSERT INTO courses VALUES(?,?,?,?,?)',course.id,user.id,1,JSON.stringify(course),at);
  await db.run('INSERT INTO revisions VALUES(?,?,?,?,?)',course.id,1,JSON.stringify(course),user.id,at);
  for(const [id,asset]of assets)await media.clone(asset,id,course.id);
  for(const dialogue of dialogues)await insertEmbeddedDialogue(db,dialogue,{ownerId:user.id,authorId:user.id,at,
   addAsset:(asset,id,courseId)=>media.clone(asset,id,courseId),findAsset:id=>assets.get(id)});
 });
 return {course,revision:1,canEdit:true,canManage:true,createdDialogues:dialogues.length};
 }catch(e){if(!req.complete)req.resume();if(e instanceof SyntaxError)throw error(422,'Некорректный JSON');throw e;}finally{await rm(dir,{recursive:true,force:true});}}
