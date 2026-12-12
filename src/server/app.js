import {compressionAvailable} from './media-compression.js';
import {createRecorderService} from './recorder-service.js';
import {importRecording} from './recording-import.js';
import {listManagedTags,changeManagedTag} from './course-tag-management.js';
import {syncTrainerLinks,inheritTrainerLinks,simulationLinkEntities,openEmbeddedDialogue} from './trainer-links.js';
import {assertLegacyMigrated} from './legacy-guard.js';
import {importSource} from './source-import.js';
import {loadConfig,assetLimit} from './config.js';
import {createMediaStore,serveMedia,migrateLegacyMedia} from './media-store.js';
import {createDownloads} from './downloads.js';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {completeSourceLibrary,sourceResponse} from './source-export.js';
import {normalizeTagName,validTagName,tagKey,mergeTags} from '../../public/course-tags.js';
import {remapAssessmentReferences} from '../../public/final-assessment.js';
import {isStaticSvg,svgHeaders} from './svg-image.js';
import {archiveCourse,archiveList,restoreArchivedCourse,emptyCourseArchive,purgeExpiredArchive} from './course-archive.js';
import {publicRead,issueDownload,issueQuestionDownload,manageShare} from './public-read.js';
import {createServer} from 'node:http';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {readFileSync,createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {validateCourse,demoCourse,remapCourseMedia,mediaUsage,validateStyle,courseMediaEntries,removeCourseAsset,copyCourseDocument,copyChapterToCourse} from '../domain/course.js';
import {openStore,transaction,courseAccess,saveCourse} from './store.js';
import {passwordHash,verifyPassword,sessionUser,setSession,hash} from './security.js';
import {offlineProfile} from './offline-profile.js';
import {importLegacyWorkspace} from './workspace-import.js';
const root=resolve(import.meta.dirname,'../../public');
const httpError=(status,message,details)=>Object.assign(new Error(message),{status,details});
const publicUser=u=>({id:u.id,email:u.email,name:u.name,role:u.role});
const accountValid=b=>typeof b.name==='string'&&b.name.trim().length>0&&b.name.length<=120&&typeof b.email==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)&&b.email.length<=254&&typeof b.password==='string'&&b.password.length>=12&&b.password.length<=200;
async function bytes(req,limit){let size=0;const chunks=[];for await(const chunk of req.iterator({destroyOnReturn:false})){size+=chunk.length;if(size>limit)throw httpError(413,'Файл слишком большой');chunks.push(chunk);}return Buffer.concat(chunks);}
async function readJson(req,limit){const raw=await bytes(req,limit);try{const b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw new Error();return b;}catch{throw httpError(400,'Некорректный JSON: ожидается объект');}}
function materialMatches(m,b,info={}){if(m?.startsWith('image/'))return imageMatches(m,b);if(m==='video/mp4'){const t=new TextDecoder('latin1').decode(b);return t.slice(4,8)==='ftyp'&&(t.includes('avc1')||info.hasAvc1);}return m==='application/octet-stream';}
function imageMatches(m,b){return m==='image/svg+xml'?isStaticSvg(b):m==='image/png'?b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')):m==='image/jpeg'?b[0]===255&&b[1]===216&&b[2]===255:m==='image/gif'?['GIF87a','GIF89a'].includes(b.subarray(0,6).toString()):m==='image/webp'?b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP':false;}
export async function createApp(options={}) {
  const config=options.config||loadConfig({...process.env,...options.env,DB_FILE:options.dbFile||options.env?.DB_FILE||process.env.DB_FILE||'data/studio.sqlite'});
  let db,media,downloads;try{db=await openStore(config);await assertLegacyMigrated(db,config);media=createMediaStore(db,config);await importLegacyWorkspace(db,config);await migrateLegacyMedia(db,media);downloads=createDownloads(db,media,config);}catch(e){await db?.close();throw e;}
  let local;try{local=await offlineProfile(db,config);}catch(e){await db.close();throw e;}
  const currentUser=req=>local?local.user:sessionUser(db,req);
  const json=(req,limit=config.limits.jsonBytes)=>readJson(req,limit),addAsset=(a,id,courseId)=>media.clone(a,id,courseId);
  const quota=async(id,extra)=>{if(config.limits.totalAssets&&(await db.get('SELECT coalesce(sum(size),0) AS n FROM assets WHERE course_id=?',id)).n+extra>config.limits.totalAssets)throw httpError(413,'Превышена квота библиотеки курса');};
  const setupToken=options.setupToken??process.env.SETUP_TOKEN??'';
  const secure=local?false:options.secure??process.env.COOKIE_SECURE==='true';
  const attempts=new Map();
  function throttle(req){
    const key=req.socket.remoteAddress||'unknown',now=Date.now();
    for(const [k,v]of attempts)if(v.reset<now)attempts.delete(k);
    const a=attempts.get(key)||{count:0,reset:now+900000};a.count++;attempts.set(key,a);
    if(a.count>30)throw httpError(429,'Слишком много попыток. Повторите через 15 минут.');
  }
  const recorder=createRecorderService({db,config,media,materialMatches,addAsset,quota});
  const archiveIO={get:async(sql,...args)=>(await db.get(sql,...args)),all:async(sql,...args)=>(await db.all(sql,...args)),run:async(sql,...args)=>(await db.run(sql,...args))};
  let archiveWork=Promise.resolve();const archiveTimer=setInterval(()=>{archiveWork=archiveWork.then(()=>purgeExpiredArchive(archiveIO)).catch(e=>console.error('Archive cleanup failed',e.message));},60000);archiveTimer.unref();
  const server=createServer(async(req,res)=>{
    const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','SAMEORIGIN');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' https://www.youtube.com https://player.kinescope.io; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; frame-src 'self' https: blob:; connect-src 'self' https://www.youtube.com https://player.kinescope.io; media-src 'self' blob: https:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'");
    try{
      const url=new URL(req.url,'http://localhost'),path=url.pathname,method=req.method;
      if(local&&!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))throw httpError(403,'Локальная версия доступна только на этом компьютере');
      if(local&&!/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(req.headers.host||''))throw httpError(403,'Откройте локальный адрес конструктора');
      if(!path.startsWith('/api/')){
        if(method!=='GET'&&method!=='HEAD')throw httpError(405,'Метод не поддерживается');
        if(/^\/trainer-stock\/[a-f0-9]{24}\.webp$/.test(path)){
          const filename=resolve(root,path.slice(1));let info;try{info=await stat(filename);}catch{throw httpError(404,'Стоковое изображение не найдено');}
          res.writeHead(200,{'Content-Type':'image/webp','Content-Length':info.size,'Cache-Control':'public, max-age=31536000, immutable'});
          if(method==='HEAD'){res.end();return;}await pipeline(createReadStream(filename),res);return;
        }
        const name=path==='/'?'index.html':/^\/view\/[a-f0-9]{64}$/.test(path)?'viewer.html':path.slice(1);
        if(!/^[a-z0-9-]+\.(html|js|css)$/.test(name)&&!['question-template.xlsx','course-studio-course-skill.zip','course-studio-codex-plugin.zip','course-studio-ai-guide.json','course-studio-ai-example.json','course-studio-ai-prompt.txt','course-studio-trainer-ai-guide.json','course-studio-trainer-ai-example.json','course-studio-trainer-ai-prompt.txt'].includes(name)&&name!=='vendor/fflate.js'&&!/^textures\/(learning|skills|play|growth|team|organic|geometry|contours)\.svg$/.test(name))throw httpError(404,'Страница не найдена');
        let file;try{file=readFileSync(resolve(root,name));}catch{throw httpError(404,'Страница не найдена');}
        if(name==='sandbox.html')res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'unsafe-inline' https:; img-src https: data: blob:; font-src https: data:; media-src https: data: blob:; frame-src https:; connect-src https:; object-src 'none'; base-uri 'none'; form-action 'none'; sandbox allow-scripts");
        res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.zip':'application/zip','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})[extname(name)],'Cache-Control':'no-cache'});res.end(method==='HEAD'?undefined:file);return;
      }
      if(path.startsWith('/api/public/')||path.startsWith('/api/downloads/')){
        const response=await publicRead(new Request('http://'+req.headers.host+req.url,{method}),{get:async(sql,...args)=>(await db.get(sql,...args)),readAsset:media.readAsset,deliverPackage:downloads.delivery,sourceDownload:downloads.source,mediaResponse:async(a,headers)=>{await serveMedia(req,res,a,media,headers);return null;}});if(response===null)return;res.writeHead(response.status,Object.fromEntries(response.headers));if(method==='HEAD'||!response.body)res.end();else await pipeline(Readable.fromWeb(response.body),res);return;
      }
      const recordingCallback=path.match(/^\/api\/recordings\/([a-f0-9-]{36})\/(upload|cancel)$/);
      if(recordingCallback&&method==='POST'){if(recordingCallback[2]==='cancel')return send(200,await recorder.nativeCancel(recordingCallback[1],req.headers.authorization));return send(201,await recorder.upload(recordingCallback[1],req));}
      if(!['GET','HEAD'].includes(method)){
        const expected=local?`http://${req.headers.host}`:config.appOrigin||process.env.APP_ORIGIN||`${secure?'https':'http'}://${req.headers.host}`;
        if(req.headers.origin!==expected)throw httpError(403,'Запрос должен поступать с адреса конструктора');
      }
      if(path==='/api/health'&&method==='GET')return send(200,{status:'ok',version:config.version,storage:db.workspace?'files':db.dialect,workspaceId:config.workspaceId||null,desktopInstance:config.desktopInstance||null,database:!!(await db.get('SELECT 1'))});
      if(path==='/api/session'&&method==='GET'){
        const u=await currentUser(req);return send(200,{user:u?publicUser(u):null,csrf:u?.csrf,offline:!!local,needsAuthorName:local?.needsName||false,needsSetup:local?false:!(await db.get('SELECT 1 FROM users LIMIT 1')),setupConfigured:setupToken.length>=24,version:config.version,compressionAvailable:await compressionAvailable(),limits:config.limits});
      }
      if(local&&(/^\/api\/(setup|login|logout|password|users)$/.test(path)||/^\/api\/courses\/[^/]+\/members$/.test(path)))throw httpError(404,'В локальной версии аккаунты не используются');
      if(path==='/api/setup'&&method==='POST'){
        throttle(req);if((await db.get('SELECT 1 FROM users LIMIT 1')))throw httpError(409,'Первичная настройка уже выполнена');
        const b=await json(req,16384);
        if(setupToken.length<24||typeof b.setupToken!=='string'||Buffer.byteLength(b.setupToken)!==Buffer.byteLength(setupToken)||!timingSafeEqual(Buffer.from(b.setupToken),Buffer.from(setupToken)))throw httpError(403,'Проверьте ключ первоначальной настройки из файла .env');
        if(!accountValid(b))throw httpError(400,'Укажите имя, email и пароль от 12 до 200 символов');
        const u={id:randomUUID(),email:b.email.toLowerCase().trim(),name:b.name.trim(),role:'admin'};
        await transaction(db,async()=>{await db.run('INSERT INTO settings(`key`,value) VALUES(?,?) AS incoming ON DUPLICATE KEY UPDATE value=settings.value','system:setup','{}');if(await db.get('SELECT 1 FROM users LIMIT 1'))throw httpError(409,'Первичная настройка уже выполнена');await db.run('INSERT INTO users VALUES(?,?,?,?,?,?)',u.id,u.email,u.name,passwordHash(b.password),u.role,new Date().toISOString());});
        const csrf=await setSession(db,res,u,secure);return send(201,{user:u,csrf});
      }
      if(path==='/api/login'&&method==='POST'){
        throttle(req);const b=await json(req,16384);
        if(typeof b.email!=='string'||typeof b.password!=='string'||b.password.length>200)throw httpError(400,'Проверьте email и пароль');
        const u=(await db.get('SELECT * FROM users WHERE email=?',b.email.toLowerCase().trim()));
        // A dummy hash keeps missing-account and wrong-password paths comparable.
        const stored=u?.password_hash||'00112233445566778899aabbccddeeff:28f771249d89d836657e6e64c5e6a6b22b196566a436a2cdbb3e52de03c676df8d1585621b37dc1e35e837fe75374cc50cfa7fc3b6920ebf7ae4919c0d36864f';
        if(!verifyPassword(b.password,stored)||!u)throw httpError(401,'Неверный email или пароль');
        const csrf=await setSession(db,res,u,secure);return send(200,{user:publicUser(u),csrf});
      }
      const user=await currentUser(req);if(!user)throw httpError(401,'Войдите в конструктор');
      if(!['GET','HEAD'].includes(method)&&req.headers['x-csrf-token']!==user.csrf)throw httpError(403,'Обновите страницу и повторите действие');
      if(local&&path==='/api/author-name'&&method==='PUT'){const b=await json(req,16384);return send(200,{user:publicUser(await local.save(b.name))});}
      if(local?.needsName)throw httpError(428,'Укажите имя автора');
      if(path==='/api/recorder'&&method==='GET')return send(200,recorder.info());
      if(path==='/api/recorder/download'&&['GET','HEAD'].includes(method)){const file=await recorder.download();res.writeHead(200,{'Content-Type':'application/zip','Content-Length':String(file.size),'Content-Disposition':'attachment; filename=course-studio-recorder.zip','Cache-Control':'no-cache'});if(method==='HEAD')return res.end();await pipeline(createReadStream(file.path),res);return;}
      const recordingStatus=path.match(/^\/api\/recordings\/([a-f0-9-]{36})$/);
      if(recordingStatus&&method==='GET')return send(200,await recorder.status(recordingStatus[1],user));
      if(recordingStatus&&method==='DELETE')return send(200,await recorder.cancel(recordingStatus[1],user));
      const recordingProject=path.match(/^\/api\/courses\/([a-f0-9-]{36})\/(recording-session|recording-import)$/);
      if(recordingProject&&method==='POST'){const row=await courseAccess(db,recordingProject[1],user);if(recordingProject[2]==='recording-session'){const body=await json(req,16384);return send(201,await recorder.create(row,user,body.revision,req.headers.origin));}return send(201,await importRecording(req,{db,config,media,user,row,revision:Number(req.headers['x-course-revision']),materialMatches,addAsset,quota}));}
      if(path==='/api/trainer-import'&&method==='POST')return send(201,await importSource(req,{db,config,media,user,materialMatches,trainerOnly:true}));
      if(path==='/api/source-import'&&method==='POST')return send(201,await importSource(req,{db,config,media,user,materialMatches}));
      if(path==='/api/logout'&&method==='POST'){
        const session=(req.headers.cookie||'').match(/(?:^|;\s*)cs_session=([^;]+)/)?.[1];if(session)(await db.run('DELETE FROM sessions WHERE token_hash=?',hash(session)));
        res.setHeader('Set-Cookie','cs_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'+(secure?'; Secure':''));return send(200,{ok:true});
      }
      if(path==='/api/password'&&method==='POST'){
        throttle(req);const b=await json(req,16384);
        if(typeof b.oldPassword!=='string'||b.oldPassword.length>200||typeof b.newPassword!=='string'||b.newPassword.length<12||b.newPassword.length>200)throw httpError(400,'Новый пароль должен содержать от 12 до 200 символов');
        const account=(await db.get('SELECT password_hash FROM users WHERE id=?',user.id));
        if(!verifyPassword(b.oldPassword,account.password_hash))throw httpError(403,'Текущий пароль указан неверно');
        await transaction(db,async()=>{(await db.run('UPDATE users SET password_hash=? WHERE id=?',passwordHash(b.newPassword),user.id));(await db.run('DELETE FROM sessions WHERE user_id=?',user.id));});
        const csrf=await setSession(db,res,user,secure);return send(200,{csrf});
      }
      if(path==='/api/course-tags/manage'&&method==='GET')return send(200,await listManagedTags(db,user));
      if(path==='/api/course-tags'){
        if(['PATCH','DELETE'].includes(method))return send(200,await changeManagedTag(db,user,await json(req,16384),method==='DELETE'));
        const prefix=local?'course-tag:shared:':`course-tag:${user.id}:`,end=`course-tag:${user.id};`;
        if(method==='GET'){const own=(await db.all('SELECT value FROM settings WHERE `key`>=? AND `key`<?',local?'course-tag:':prefix,local?'course-tag;':end)).map(r=>JSON.parse(r.value).name),rows=(await db.all("SELECT JSON_UNQUOTE(JSON_EXTRACT(c.document,'$.tags')) AS tags FROM courses c LEFT JOIN members m ON m.course_id=c.id AND m.user_id=? WHERE NOT EXISTS(SELECT 1 FROM settings WHERE `key`=CONCAT('archive:',c.id)) AND (c.owner_id=? OR m.user_id=? OR ?='admin')",user.id,user.id,user.id,user.role));return send(200,mergeTags(own,...rows.map(r=>JSON.parse(r.tags||'[]'))));}
        if(method==='POST'){const b=await json(req,16384),name=normalizeTagName(b.name);if(!validTagName(name))throw httpError(422,'Название тега: от 1 до 60 символов');const key=prefix+encodeURIComponent(tagKey(name));(await db.run('INSERT INTO settings(`key`,value) VALUES(?,?) AS incoming ON DUPLICATE KEY UPDATE value=settings.value',key,JSON.stringify({name})));return send(201,JSON.parse((await db.get('SELECT value FROM settings WHERE `key`=?',key)).value));}
      }
      if(path==='/api/theme-presets'){
        if(method==='GET')return send(200,(await db.all('SELECT id,name,theme FROM theme_presets WHERE (user_id=? OR ?=1) ORDER BY name',user.id,local?1:0)).map(r=>({...r,theme:JSON.parse(r.theme)})));
        if(method==='POST'){const b=await json(req,16384);if(typeof b.name!=='string'||!b.name.trim()||b.name.length>100||!validateStyle(b.theme))throw httpError(422,'Добавьте название темы и проверьте оформление');if((await db.get('SELECT count(*) AS n FROM theme_presets WHERE user_id=?',user.id)).n>=50)throw httpError(422,'Максимум 50 собственных тем');const preset={id:randomUUID(),name:b.name.trim(),theme:b.theme};(await db.run('INSERT INTO theme_presets VALUES(?,?,?,?)',preset.id,user.id,preset.name,JSON.stringify(preset.theme)));return send(201,preset);}
      }
      if(path==='/api/users'){
        if(user.role!=='admin')throw httpError(403,'Только администратор управляет пользователями');
        if(method==='GET')return send(200,(await db.all('SELECT id,email,name,role FROM users ORDER BY name')));
        if(method==='POST'){
          const b=await json(req,16384);if(!accountValid(b)||!['admin','author'].includes(b.role))throw httpError(400,'Проверьте данные пользователя; пароль минимум 12 символов');
          if((await db.get('SELECT 1 FROM users WHERE email=?',b.email.toLowerCase().trim())))throw httpError(409,'Email уже используется');
          const id=randomUUID();(await db.run('INSERT INTO users VALUES(?,?,?,?,?,?)',id,b.email.toLowerCase().trim(),b.name.trim(),passwordHash(b.password),b.role,new Date().toISOString()));return send(201,{id});
        }
      }
      if(path==='/api/archive'&&method==='GET')return send(200,await archiveList(user,archiveIO));
      if(path==='/api/archive/empty'&&method==='POST')return send(200,await emptyCourseArchive(user,archiveIO));
      const archiveRestore=path.match(/^\/api\/archive\/([a-f0-9-]{36})\/restore$/);if(archiveRestore&&method==='POST')return send(200,await restoreArchivedCourse(archiveRestore[1],user,archiveIO));
      if(path==='/api/courses'&&method==='GET'){
        const rows=(await db.all(`SELECT c.id,c.revision,c.updated_at,c.owner_id,c.document,(SELECT r.created_at FROM revisions r WHERE r.course_id=c.id ORDER BY r.revision LIMIT 1) AS created_at,u.name AS owner_name,m.role AS member_role,(SELECT COALESCE(SUM(size),0) FROM assets WHERE course_id=c.id) AS media_bytes FROM courses c JOIN users u ON u.id=c.owner_id LEFT JOIN members m ON m.course_id=c.id AND m.user_id=? WHERE NOT EXISTS(SELECT 1 FROM settings WHERE \`key\`=CONCAT('archive:',c.id)) AND (c.owner_id=? OR m.user_id=? OR ?='admin') ORDER BY c.updated_at DESC`,user.id,user.id,user.id,user.role));
        const documents=new Map(rows.map(row=>[row.id,JSON.parse(row.document)]));
        const catalog=rows.map(r=>{const d=documents.get(r.id);return {id:r.id,kind:d.kind||'course',title:d.title,description:d.description,tags:d.tags||[],mode:d.mode,chapters:d.chapters.length,blocks:d.chapters.reduce((a,c)=>a+c.blocks.length,0),accent:d.theme.accent,revision:r.revision,updatedAt:r.updated_at,createdAt:r.created_at||r.updated_at,ownerName:r.owner_name,sizeBytes:Buffer.byteLength(r.document)+r.media_bytes,canManage:user.role==='admin'||r.owner_id===user.id,canEdit:user.role==='admin'||r.owner_id===user.id||r.member_role==='editor'};});
        const byId=new Map(catalog.map(entry=>[entry.id,entry]));
        if(catalog.some(entry=>entry.kind!=='course')){
          const blocks=new Map(catalog.filter(entry=>entry.kind==='course').map(entry=>[entry.id,new Map(documents.get(entry.id).chapters.flatMap(ch=>ch.blocks).map(block=>[block.id,block]))]));
          const links=await db.all("SELECT value FROM settings WHERE `key` LIKE 'trainer-link:%' OR `key` LIKE 'simulation-link:%'");
          for(const row of links){
            const {sourceId,targetId,blockId}=JSON.parse(row.value),source=byId.get(sourceId),target=byId.get(targetId);
            const block=blocks.get(targetId)?.get(blockId);
            if(!source||source.kind==='course'||target?.kind!=='course'||block?.type!==source.kind||block.trainerSource?.id!==sourceId)continue;
            source.usedInCourses??=[];
            if(!source.usedInCourses.some(course=>course.id===targetId))source.usedInCourses.push({id:targetId,title:target.title,accent:target.accent});
          }
        }
        return send(200,catalog);
      }
      if(path==='/api/courses'&&method==='POST'){
        const b=await json(req),doc=b.demo?demoCourse():b.course;
        const errors=validateCourse(doc);if(errors.length)throw httpError(422,'Проверьте структуру курса',errors);
        // Native import always creates a new identity and checks every embedded asset.
        const imported=Array.isArray(b.assets)?b.assets:[];if(imported.length>1000)throw httpError(422,'Слишком много материалов');
        const blobs=new Map();let total=0;
        for(const a of imported){
          if(!a||typeof a.base64!=='string'||!doc.assets.some(x=>x.id===a.id))throw httpError(422,'Некорректный материал импорта');
          const meta=doc.assets.find(x=>x.id===a.id),buf=Buffer.from(a.base64,'base64');total+=buf.length;
          if(buf.length>assetLimit(meta.mime,config.limits)||(config.limits.totalAssets&&total>config.limits.totalAssets)||!materialMatches(meta.mime,buf))throw httpError(422,'Неподдерживаемое или слишком большое изображение');
          blobs.set(a.id,{...meta,...media.putBuffer(buf)});
        }
        if(doc.assets.some(a=>!blobs.has(a.id)))throw httpError(422,'Для каждого материала нужны данные в assets пакета');
        const d=structuredClone(doc);d.id=randomUUID();const at=new Date().toISOString();
        const assetMap=new Map([...blobs].map(([id])=>[id,randomUUID()]));
        d.assets=d.assets.map(a=>({...a,id:assetMap.get(a.id)}));
        d.chapters.forEach(ch=>{const old=ch.id;ch.id=randomUUID();assetMap.set(old,ch.id);ch.blocks.forEach(block=>{const old=block.id;block.id=randomUUID();assetMap.set(old,block.id);});});remapAssessmentReferences(d,assetMap);remapCourseMedia(d,assetMap);
        await transaction(db,async()=>{
          (await db.run('INSERT INTO courses VALUES(?,?,?,?,?)',d.id,user.id,1,JSON.stringify(d),at));
          (await db.run('INSERT INTO revisions VALUES(?,?,?,?,?)',d.id,1,JSON.stringify(d),user.id,at));
          for(const a of blobs.values())await addAsset(a,assetMap.get(a.id),d.id);
        });return send(201,{course:d,revision:1,canEdit:true,canManage:true});
      }
      const am=path.match(/^\/api\/assets\/([a-f0-9-]{36})$/);
      if(am&&['GET','HEAD'].includes(method)){
        const a=(await db.get('SELECT * FROM assets WHERE id=?',am[1]));if(!a||!await courseAccess(db,a.course_id,user))throw httpError(404,'Материал не найден');
        const document=a.mime==='application/octet-stream';
        const preview=document&&url.searchParams.get('preview')==='1'
          ?/\.pdf$/i.test(a.name)?'application/pdf':/\.(txt|csv|log|md|json)$/i.test(a.name)?'text/plain; charset=utf-8':null
          :null;
        await serveMedia(req,res,a,media,{
          ...svgHeaders(a.mime),...(preview?{'Content-Type':preview}:{}),
          ...(document&&!preview?{'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(a.name)}:{}),
          'Cache-Control':'private, max-age=300'
        });return;
      }
      const embeddedDialogue=path.match(/^\/api\/courses\/([a-f0-9-]{36})\/dialogues\/([a-f0-9-]{36})$/);
      if(embeddedDialogue&&method==='POST'){
        const {revision}=await json(req,16384);
        if(!Number.isInteger(revision)||revision<1)throw httpError(422,'Укажите текущую версию курса');
        const result=await openEmbeddedDialogue(db,{targetId:embeddedDialogue[1],blockId:embeddedDialogue[2],revision,user,addAsset});
        return send(result.created?201:200,result);
      }
      const trainerCopy=path.match(/^\/api\/(trainers|simulations)\/([a-f0-9-]{36})\/copy$/);
      if(trainerCopy&&method==='POST'){
        const b=await json(req,16384),validId=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
        if(!validId(b.targetCourseId)||!Number.isInteger(b.sourceRevision)||b.sourceRevision<1||!Number.isInteger(b.targetRevision)||b.targetRevision<1||b.resourcesOnly!==undefined&&typeof b.resourcesOnly!=='boolean'||!b.resourcesOnly&&!validId(b.chapterId)||b.beforeId!==undefined&&b.beforeId!==null&&!validId(b.beforeId))throw httpError(422,'Выберите курс и актуальные версии проектов');
        const sourceRow=await courseAccess(db,trainerCopy[2],user),targetRow=await courseAccess(db,b.targetCourseId,user);
        if(!sourceRow?.canEdit||!targetRow?.canEdit)throw httpError(403,'Нет доступа к тренажёру или курсу');
        if(sourceRow.revision!==b.sourceRevision||targetRow.revision!==b.targetRevision)throw httpError(409,'Проект изменился. Обновите его перед вставкой.');
        const source=JSON.parse(sourceRow.document),target=JSON.parse(targetRow.document);
        const sourceType=trainerCopy[1]==='simulations'?'software-simulation':'dialogue-trainer',linkPrefix=sourceType==='software-simulation'?'simulation-link:':'trainer-link:';
        if(source.kind!==sourceType||source.id===target.id)throw httpError(422,'Выберите другой тренажёр нужного типа');
        const copied=copyCourseDocument(source),block=copied.course.chapters[0].blocks[0],materials=[];
        if(b.resourcesOnly){if(sourceType!=='dialogue-trainer'||target.kind!=='dialogue-trainer')throw httpError(422,'Библиотека доступна в редакторе диалогов');const content=target.chapters[0].blocks[0].content;content.backgrounds.push(...block.content.backgrounds);content.characters.push(...block.content.characters);}
        else {if((target.kind||'course')!=='course')throw httpError(422,'Выберите курс');const chapter=target.chapters.find(ch=>ch.id===b.chapterId);if(!chapter||chapter.kind==='final-test')throw httpError(422,'Выберите главу курса');const index=b.beforeId?chapter.blocks.findIndex(bl=>bl.id===b.beforeId):chapter.blocks.length;if(index<0)throw httpError(409,'Место вставки больше не существует');block.trainerSource={id:source.id,revision:sourceRow.revision};chapter.blocks.splice(index,0,block);}
        for(const [oldId,newId]of copied.assetMap){const a=(await db.get('SELECT * FROM assets WHERE id=? AND course_id=?',oldId,source.id));if(!a)throw httpError(409,'Материал тренажёра отсутствует');materials.push({...a,newId});}
        target.assets.push(...copied.course.assets);await quota(target.id,materials.reduce((n,a)=>n+a.size,0));
        const errors=validateCourse(target);if(errors.length)throw httpError(422,'Не удалось добавить тренажёр',errors);
        const saved=await saveCourse(db,targetRow,target,b.targetRevision,user.id,async()=>{if(!(await db.get('SELECT 1 FROM courses WHERE id=? AND revision=? AND NOT EXISTS(SELECT 1 FROM settings WHERE `key`=?) FOR SHARE',source.id,b.sourceRevision,'archive:'+source.id)))throw httpError(409,'Исходный тренажёр изменился');for(const a of materials)await addAsset(a,a.newId,target.id);if(!b.resourcesOnly)(await db.run('INSERT INTO settings(`key`,value) VALUES(?,?)',linkPrefix+target.id+':'+block.id,JSON.stringify({sourceId:source.id,targetId:target.id,blockId:block.id,assets:Object.fromEntries(copied.assetMap),...(sourceType==='software-simulation'?{entities:simulationLinkEntities(source.chapters[0].blocks[0].content,block.content)}:{})})));});
        if(!saved)throw httpError(409,'Целевой проект изменился');return send(201,{blockId:block.id,revision:saved.revision});
      }
      const chapterCopy=path.match(/^\/api\/courses\/([a-f0-9-]{36})\/chapters\/([a-f0-9-]{36})\/copy$/);
      if(chapterCopy&&method==='POST'){
        const [,sourceId,chapterId]=chapterCopy,b=await json(req,16384),sourceRow=await courseAccess(db,sourceId,user);
        if(!sourceRow?.canEdit)throw httpError(403,'Нет доступа к копированию главы');
        if(typeof b.targetCourseId!=='string'||!/^[a-f0-9-]{36}$/.test(b.targetCourseId)||!Number.isInteger(b.sourceRevision)||!Number.isInteger(b.targetRevision)||b.sourceRevision<1||b.targetRevision<1)throw httpError(422,'Выберите курс и актуальные версии');
        const targetRow=await courseAccess(db,b.targetCourseId,user);if(!targetRow?.canEdit)throw httpError(403,'Нет доступа к изменению выбранного курса');
        if(sourceRow.revision!==b.sourceRevision||targetRow.revision!==b.targetRevision)throw httpError(409,'Один из курсов изменился. Обновите курсы и повторите копирование.');
        const prepared=copyChapterToCourse(JSON.parse(sourceRow.document),JSON.parse(targetRow.document),chapterId),materials=[];
        for(const [oldId,newId]of prepared.assetMap){const asset=(await db.get('SELECT * FROM assets WHERE id=? AND course_id=?',oldId,sourceId));if(!asset)throw httpError(409,'Не найден материал исходной главы');materials.push({...asset,newId});}
        await quota(targetRow.id,materials.reduce((n,a)=>n+a.size,0));
        const saved=await saveCourse(db,targetRow,prepared.course,b.targetRevision,user.id,async()=>{
          if(!(await db.get('SELECT 1 FROM courses WHERE id=? AND revision=? AND NOT EXISTS(SELECT 1 FROM settings WHERE `key`=?) FOR SHARE',sourceId,b.sourceRevision,'archive:'+sourceId)))throw httpError(409,'Исходный курс изменился. Повторите копирование.');
          for(const asset of materials)await addAsset(asset,asset.newId,targetRow.id);
        });if(!saved)throw httpError(409,'Целевой курс изменился. Обновите список и повторите копирование.');
        return send(201,{targetCourseId:targetRow.id,chapterId:prepared.chapter.id,revision:saved.revision});
      }
      const cleanupRoute=path.match(/^\/api\/courses\/([a-f0-9-]{36})\/assets\/cleanup$/);
      if(cleanupRoute&&method==='POST'){
        const id=cleanupRoute[1],row=await courseAccess(db,id,user);if(!row?.canEdit)throw httpError(403,'Нет доступа к материалам');const b=await json(req,16384);if(b.revision!==row.revision)throw httpError(409,'Курс уже изменён другим автором');const doc=JSON.parse(row.document),used=new Set(courseMediaEntries(doc).map(e=>e.holder[e.key])),assets=(await db.all('SELECT id,size FROM assets WHERE course_id=?',id)),unused=assets.filter(a=>!used.has('asset:'+a.id));
        if(!unused.length)return send(200,{count:0,removed:[],revision:row.revision,course:doc});for(const a of unused)removeCourseAsset(doc,a.id);const saved=await saveCourse(db,row,doc,b.revision,user.id,async()=>{for(const a of unused)(await db.run('DELETE FROM assets WHERE id=? AND course_id=?',a.id,id));});if(!saved)throw httpError(409,'Курс уже изменён другим автором');return send(200,{...saved,count:unused.length,removed:unused.map(a=>a.id),bytes:unused.reduce((n,a)=>n+a.size,0),course:doc});
      }
      const assetRoute=path.match(/^\/api\/courses\/([a-f0-9-]{36})\/assets\/([a-f0-9-]{36})$/);
      if(assetRoute&&['PATCH','DELETE'].includes(method)){
        const [,id,assetId]=assetRoute,row=await courseAccess(db,id,user);if(!row?.canEdit)throw httpError(403,'Нет доступа к изменению материалов');
        const asset=(await db.get('SELECT * FROM assets WHERE id=? AND course_id=?',assetId,id));if(!asset)throw httpError(404,'Материал не найден');
        const b=await json(req),doc=b.course,errors=validateCourse(doc);if(errors.length||doc.id!==id||!Number.isInteger(b.revision)||b.revision<1)throw httpError(422,'Проверьте курс',errors);
        if(method==='DELETE'&&(doc.assets.some(a=>a.id===assetId)||mediaUsage(doc,'asset:'+assetId).length))throw httpError(422,'Сначала уберите ссылки на удаляемый файл');
        if(method==='PATCH'&&(typeof b.name!=='string'||!b.name.trim()||b.name.length>300))throw httpError(422,'Название файла: от 1 до 300 символов');
        for(const a of doc.assets){const actual=(await db.get('SELECT * FROM assets WHERE id=? AND course_id=?',a.id,id));if(!actual||actual.mime!==a.mime||a.name!==(method==='PATCH'&&a.id===assetId?b.name:actual.name))throw httpError(422,'Материал недоступен этому курсу');}
        const saved=await saveCourse(db,row,doc,b.revision,user.id,async()=>{if(method==='DELETE')(await db.run('DELETE FROM assets WHERE id=? AND course_id=?',assetId,id));else (await db.run('UPDATE assets SET name=? WHERE id=? AND course_id=?',b.name,assetId,id));});
        if(!saved)throw httpError(409,'Курс уже изменён другим автором. Обновите страницу.');return send(200,{...saved,ok:true});
      }
      const match=path.match(/^\/api\/courses\/([a-f0-9-]{36})(?:\/(package-link|export|export-link|question-download-link|share|history|restore|members|assets|copy))?$/);
      if(match){
        const [,id,action]=match,row=await courseAccess(db,id,user);if(!row)throw httpError(404,'Курс не найден или нет доступа');
        if(!action&&method==='GET')return send(200,{course:JSON.parse(row.document),revision:row.revision,canEdit:row.canEdit,canManage:row.canManage});
        if(action==='copy'&&method==='POST'){
          if(!row.canEdit)throw httpError(403,'Нет доступа к копированию курса');
          const assets=(await db.all('SELECT * FROM assets WHERE course_id=?',id)),source=JSON.parse(row.document);if(source.assets.some(a=>!assets.some(x=>x.id===a.id)))throw httpError(409,'Материалы курса изменились. Обновите страницу.');source.assets=assets.map(a=>({id:a.id,name:a.name,mime:a.mime}));
          const {course:d,assetMap}=copyCourseDocument(source),at=new Date().toISOString();await transaction(db,async()=>{(await db.run('INSERT INTO courses VALUES(?,?,?,?,?)',d.id,user.id,1,JSON.stringify(d),at));(await db.run('INSERT INTO revisions VALUES(?,?,?,?,?)',d.id,1,JSON.stringify(d),user.id,at));for(const a of assets)await addAsset(a,assetMap.get(a.id),d.id);});return send(201,{course:d,revision:1,canEdit:true,canManage:true});
        }
        if(action==='share'){
          if(!row.canManage)throw httpError(403,'Управление ссылкой доступно владельцу и администратору');if(!['GET','POST','DELETE'].includes(method))throw httpError(405,'Метод не поддерживается');const b=method==='POST'?await json(req,16384):{};return send(200,await manageShare(id,method,b,{get:async(sql,...args)=>(await db.get(sql,...args)),run:async(sql,...args)=>(await db.run(sql,...args))}));
        }
        if(action==='package-link'&&method==='POST'){const body=await json(req,16384);return send(201,await downloads.packageLink(row,body,user.id));}
        if(action==='question-download-link'&&method==='POST'){const body=await json(req,Math.ceil(config.limits.questionBytes*1.4));return send(201,await issueQuestionDownload(id,body,{run:async(sql,...args)=>(await db.run(sql,...args)),limit:config.limits.questionBytes}));}
        if(action==='export-link'&&method==='POST'){
          const b=await json(req),doc=b.course||JSON.parse(row.document),errors=validateCourse(doc);if(errors.length||doc.id!==id)throw httpError(422,'Проверьте исходник курса',errors);for(const a of doc.assets)if(!(await db.get('SELECT 1 FROM assets WHERE id=? AND course_id=?',a.id,id)))throw httpError(422,'Материал недоступен этому курсу');const full=await completeSourceLibrary(doc,async(sql,...args)=>(await db.all(sql,...args)));return send(201,await issueDownload(full,{run:async(sql,...args)=>(await db.run(sql,...args))},b.format||'json'));
        }
        if(action==='export'&&method==='GET'){
          const doc=await completeSourceLibrary(JSON.parse(row.document),async(sql,...args)=>(await db.all(sql,...args))),response=await downloads.source(doc,{format:'json',method});res.writeHead(response.status,Object.fromEntries(response.headers));await pipeline(Readable.fromWeb(response.body),res);return;
        }
        if(action==='assets'&&method==='GET')return send(200,(await db.all('SELECT id,name,mime,size FROM assets WHERE course_id=? ORDER BY name',id)));
        if(action==='history'&&method==='GET')return send(200,(await db.all('SELECT r.revision,r.created_at AS createdAt,u.name AS authorName FROM revisions r JOIN users u ON u.id=r.author_id WHERE r.course_id=? ORDER BY r.revision DESC LIMIT 50',id)));
        if(action==='members'){
          if(!row.canManage)throw httpError(403,'Управление доступом доступно владельцу и администратору');
          if(method==='GET')return send(200,(await db.all('SELECT m.user_id AS userId,m.role,u.name,u.email FROM members m JOIN users u ON u.id=m.user_id WHERE course_id=?',id)));
          if(method==='POST'){
            const b=await json(req,16384);const target=typeof b.email==='string'?(await db.get('SELECT id FROM users WHERE email=?',b.email.toLowerCase().trim())):null;
            if(!target)throw httpError(404,'Пользователь с таким email не найден. Сначала создайте аккаунт.');
            if(target.id===row.owner_id)throw httpError(400,'Владелец уже имеет полный доступ');
            if(!['editor','viewer','remove'].includes(b.role))throw httpError(400,'Некорректная роль');
            if(b.role==='remove')(await db.run('DELETE FROM members WHERE course_id=? AND user_id=?',id,target.id));
            else (await db.run('INSERT INTO members VALUES(?,?,?) AS incoming ON DUPLICATE KEY UPDATE role=incoming.role',id,target.id,b.role));
            return send(200,{ok:true});
          }
        }
        if(!row.canEdit)throw httpError(403,'У вас доступ только для просмотра');
        if(action==='assets'&&method==='POST'){
          const mime=req.headers['content-type']?.split(';')[0],limit=assetLimit(mime,config.limits);if(!mime||(!mime.startsWith('image/')&&mime!=='video/mp4'&&mime!=='application/octet-stream'))throw httpError(415,'Неподдерживаемый тип');if(Number(req.headers['content-length']||0)>limit){req.resume();throw httpError(413,'Файл превышает '+limit/1048576+' МБ');}
          const stored=await media.receive(req,limit,mime,(head,info)=>materialMatches(mime,head,info));const uploaded=await transaction(db,async()=>{if(!await db.get('SELECT id FROM courses WHERE id=? FOR UPDATE',id))throw httpError(404,'Курс не найден');await quota(id,stored.size);const existing=(await db.get('SELECT id,name,mime,size FROM assets WHERE course_id=? AND mime=? AND sha256=?',id,mime,stored.sha256));if(existing&&req.headers['x-source-restore']!=='true')return {status:200,body:{...existing,deduplicated:true}};let name;try{name=decodeURIComponent(req.headers['x-file-name']||'file');}catch{throw httpError(400,'Некорректное имя');}if(!name.trim()||/[\x00-\x1f]/.test(name))throw httpError(400,'Некорректное имя');const asset={id:randomUUID(),name:name.slice(0,300),mime};await addAsset({...asset,...stored},asset.id,id);return {status:201,body:{...asset,size:stored.size}};});return send(uploaded.status,uploaded.body);
        }
        if(!action&&method==='PUT'){
          const b=await json(req),errors=validateCourse(b.course);
          if(errors.length)throw httpError(422,'Проверьте данные курса',errors);
          if((b.course.kind||'course')!==(JSON.parse(row.document).kind||'course'))throw httpError(422,'Тип проекта нельзя менять после создания');
          if(b.course.id!==id||!Number.isInteger(b.revision)||b.revision<1)throw httpError(400,'Некорректные ID курса или версия');
          for(const a of b.course.assets)if(!(await db.get('SELECT 1 FROM assets WHERE id=? AND course_id=? AND name=? AND mime=?',a.id,id,a.name,a.mime)))throw httpError(422,'Материал недоступен этому курсу');
          const saved=await saveCourse(db,row,b.course,b.revision,user.id,['dialogue-trainer','software-simulation'].includes(b.course.kind)?async()=>await syncTrainerLinks(db,b.course,b.revision+1,user.id,{addAsset,quota}):async()=>await inheritTrainerLinks(db,b.course));if(!saved)throw httpError(409,'Курс уже изменён другим автором. Ваши правки остались в редакторе.');return send(200,saved);
        }
        if(action==='restore'&&method==='POST'){
          const b=await json(req,16384);if(!Number.isInteger(b.revision)||!Number.isInteger(b.targetRevision))throw httpError(400,'Некорректная версия');
          const old=(await db.get('SELECT document FROM revisions WHERE course_id=? AND revision=?',id,b.targetRevision));if(!old)throw httpError(404,'Версия не найдена');
          const doc=JSON.parse(old.document);for(const a of doc.assets){const actual=(await db.get('SELECT name,mime FROM assets WHERE id=? AND course_id=?',a.id,id));if(!actual)throw httpError(409,'В этой версии есть удалённые из библиотеки файлы. Восстановление недоступно.');a.name=actual.name;a.mime=actual.mime;}
          const saved=await saveCourse(db,row,doc,b.revision,user.id,['dialogue-trainer','software-simulation'].includes(doc.kind)?async()=>await syncTrainerLinks(db,doc,b.revision+1,user.id,{addAsset,quota}):async()=>await inheritTrainerLinks(db,doc));if(!saved)throw httpError(409,'Курс уже изменён. Обновите страницу.');return send(200,saved);
        }
        if(!action&&method==='DELETE'){
          const b=await json(req,16384);return send(200,await archiveCourse(row,b.revision,user,archiveIO));
        }
      }
      throw httpError(404,'Действие не найдено');
    }catch(e){if(!req.complete)req.resume();if(!e.status)console.error('Request failed',e.message);if(!res.headersSent)send(e.status||500,{error:e.status?e.message:'Ошибка сервера',details:e.details});else res.destroy(e);}
  });
  server.requestTimeout=config.timeout;server.headersTimeout=15000;
  let closed;const closeStore=()=>closed||=(async()=>{clearInterval(archiveTimer);await archiveWork;await downloads.close();await db.close();})();server.on('close',()=>{void closeStore();});return {server,db,closed:closeStore};
}
