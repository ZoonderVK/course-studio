import {randomUUID,randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {writeFile,rm,stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import {courseAccess} from './store.js';
import {importRecording} from './recording-import.js';
const fail=(status,message)=>Object.assign(Error(message),{status}),digest=value=>createHash('sha256').update(value).digest('hex'),key=id=>'recording:'+id;
export function recorderOrigin(value){try{const u=new URL(value);if(u.origin!==value||u.username||u.password||!(u.protocol==='https:'||u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)))throw Error();return u.origin;}catch{throw fail(422,'Для записи нужен HTTPS-адрес сервера или localhost');}}
export function createRecorderService(context,{platform=process.platform,launch=spawn}={}){
 const {db,config}=context,exe=resolve(import.meta.dirname,'../../public/recorder/course-studio-recorder.exe'),archive=resolve(import.meta.dirname,'../../public/recorder/course-studio-recorder.zip');
 async function read(id){const row=await db.get('SELECT value FROM settings WHERE `key`=?',key(id));if(!row)throw fail(404,'Сеанс записи не найден');return {raw:row.value,value:JSON.parse(row.value)};}
 const summary=(id,t)=>({id,state:t.state,courseId:t.courseId,expiresAt:t.expiresAt,...(t.result?{result:t.result}:{}),...(t.error?{error:t.error}:{})});
 async function authenticate(id,authorization){const ticket=await read(id),token=/^Bearer ([a-f0-9]{64})$/.exec(authorization||'')?.[1];if(!token||!timingSafeEqual(Buffer.from(digest(token)),Buffer.from(ticket.value.secretHash)))throw fail(403,'Недействительный запрос записи');if(ticket.value.expiresAt<Date.now())throw fail(410,'Сеанс записи истёк. Сохраните ZIP и загрузите его в редакторе.');return ticket;}
 return {
  info(){return {nativeLaunch:!!config.offline&&platform==='win32'&&existsSync(exe),available:existsSync(exe)&&existsSync(archive),download:'/api/recorder/download',version:config.version};},
  async download(){const info=await stat(archive).catch(()=>null);if(!info)throw fail(503,'Модуль записи ещё не собран. Обновите поставку.');return {path:archive,size:info.size};},
  async create(row,user,revision,origin){
   if(!row?.canEdit)throw fail(403,'Нет доступа к симуляции');const course=JSON.parse(row.document);if(course.kind!=='software-simulation'||revision!==row.revision)throw fail(revision!==row.revision?409:422,'Сохраните актуальную симуляцию перед записью');origin=recorderOrigin(origin);
   await db.run("DELETE FROM settings WHERE `key` LIKE 'recording:%' AND CAST(JSON_UNQUOTE(JSON_EXTRACT(value,'$.expiresAt')) AS UNSIGNED)<?",Date.now());
   const active=(await db.all("SELECT value FROM settings WHERE `key` LIKE 'recording:%'")).map(r=>JSON.parse(r.value)).filter(t=>t.userId===user.id&&['pending','uploading'].includes(t.state));if(active.length>=5)throw fail(429,'Завершите или отмените предыдущую запись');
   const id=randomUUID(),token=randomBytes(32).toString('hex'),ticket={courseId:row.id,userId:user.id,revision,origin,secretHash:digest(token),state:'pending',expiresAt:Date.now()+7200000};await db.run('INSERT INTO settings(`key`,value) VALUES(?,?)',key(id),JSON.stringify(ticket));
   const uploadUrl=origin+'/api/recordings/'+id+'/upload',request={version:1,uploadUrl,token,title:course.title,mode:course.chapters[0].blocks[0].content.mode},link=new URL('coursestudio-recorder://record');for(const [k,v]of Object.entries(request))link.searchParams.set(k,String(v));
   let launched=false;if(this.info().nativeLaunch){const file=join(config.tempDir,'recorder-'+id+'.json');await writeFile(file,JSON.stringify(request),{mode:0o600});try{const child=launch(exe,['--request',file],{stdio:'ignore',windowsHide:false});child.on('error',()=>{void rm(file,{force:true});});child.on('exit',()=>{void rm(file,{force:true});});launched=true;}catch{await rm(file,{force:true});}}
   return {...summary(id,ticket),launchUrl:link.href,launched,download:'/api/recorder/download'};
  },
  async status(id,user){const {value}=await read(id);if(value.userId!==user.id&&user.role!=='admin')throw fail(403,'Это запись другого автора');const row=await courseAccess(db,value.courseId,user);if(!row?.canEdit)throw fail(403,'Нет доступа к симуляции');if(value.expiresAt<Date.now()&&value.state!=='complete')return {...summary(id,value),state:'expired'};return summary(id,value);},
  async cancel(id,user){const {raw,value}=await read(id);if(value.userId!==user.id&&user.role!=='admin')throw fail(403,'Это запись другого автора');if(value.state==='pending')await db.run('UPDATE settings SET value=? WHERE `key`=? AND value=?',JSON.stringify({...value,state:'cancelled'}),key(id),raw);return {ok:true};},
  async nativeCancel(id,authorization){const {raw,value}=await authenticate(id,authorization);if(value.state==='pending')await db.run('UPDATE settings SET value=? WHERE `key`=? AND value=?',JSON.stringify({...value,state:'cancelled'}),key(id),raw);return {ok:true};},
  async upload(id,req){
   const {raw,value}=await authenticate(id,req.headers.authorization);if(value.state!=='pending')throw fail(409,'Сеанс уже завершён или запись передаётся');const claim={...value,state:'uploading',error:''},claimed=JSON.stringify(claim);
   const updated=await db.run('UPDATE settings SET value=? WHERE `key`=? AND value=?',claimed,key(id),raw);if((updated?.meta?.changes??updated?.changes)!==1)throw fail(409,'Запись уже передаётся');
   try{const account=await db.get('SELECT id,role FROM users WHERE id=?',value.userId);if(!account)throw fail(403,'Автор записи недоступен');const row=await courseAccess(db,value.courseId,account);const result=await importRecording(req,{...context,user:account,row,revision:value.revision,onCommit:async result=>{const t=await read(id);if(t.raw!==claimed)throw fail(409,'Сеанс изменился');await db.run('UPDATE settings SET value=? WHERE `key`=?',JSON.stringify({...value,state:'complete',result}),key(id));}});return {ok:true,added:result.added,courseId:value.courseId};
   }catch(error){await db.run('UPDATE settings SET value=? WHERE `key`=? AND value=?',JSON.stringify({...value,state:'pending',error:error.status?error.message:'Не удалось добавить запись. Сохраните ZIP и повторите загрузку.'}),key(id),claimed);throw error;}
  }
 };
}
