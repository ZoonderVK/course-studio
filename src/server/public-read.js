import {sourceResponse} from './source-export.js';
import {deliveryResources} from '../domain/package-resources.js';
import {packageFilename} from '../../public/export-package.js';
import {exportFormats,exportSettings,validExportSettings,exportErrors} from '../../public/export-model.js';
import {svgHeaders} from './svg-image.js';
import {courseMediaEntries} from '../domain/course.js';
export const opaqueToken=()=>{const bytes=crypto.getRandomValues(new Uint8Array(32));return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');};
export async function tokenHash(token){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');}
const encode64=bytes=>{let text='';for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(text);};
const json=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}});
export async function exportPackage(doc,{get,readAsset,limit=20*1024*1024}){
 const assets=[];let total=0;for(const meta of doc.assets){const row=await get('SELECT * FROM assets WHERE id=? AND course_id=?',meta.id,doc.id);if(!row)throw Object.assign(Error('Не найден материал курса'),{status:409});const object=await readAsset(row);if(!object)throw Object.assign(Error('Не найден файл материала'),{status:409});const bytes=new Uint8Array(await object.arrayBuffer());total+=bytes.length;if(total>limit)throw Object.assign(Error('Размер материалов превышает лимит экспорта'),{status:413});assets.push({id:meta.id,base64:encode64(bytes)});}return {format:'course-studio',version:1,course:doc,assets};
}
export function validateDelivery(row,body){
 const doc=JSON.parse(row.document),format=body.format;if(!Object.hasOwn(exportFormats,format)||!Number.isInteger(body.revision)||body.revision!==row.revision)throw Object.assign(Error('Курс изменился или выбран неверный формат. Сохраните курс и повторите экспорт.'),{status:body.revision!==row.revision?409:422});
 if(exportErrors(doc).length||!validExportSettings({...exportSettings(doc),format}))throw Object.assign(Error('Добавьте материал курса и проверьте настройки экспорта'),{status:422});
 return {doc,format};
}
export async function issueDeliveryDownload(row,body,{run,preparedId}){
 const {doc,format}=validateDelivery(row,body);
 const token=opaqueToken(),expiresAt=Date.now()+10*60*1000;await run("DELETE FROM settings WHERE `key` LIKE 'download:%' AND CAST(JSON_UNQUOTE(JSON_EXTRACT(value,'$.expiresAt')) AS UNSIGNED)<?",Date.now());await run('INSERT INTO settings(`key`,value) VALUES(?,?)','download:'+await tokenHash(token),JSON.stringify({courseId:doc.id,revision:row.revision,delivery:format,preparedId,expiresAt}));return {path:'/api/downloads/'+token,filename:packageFilename(doc,format),expiresAt};
}
export async function issueDownload(doc,{run},format='json'){
 if(!['json','source-zip'].includes(format))throw Object.assign(Error('Неизвестный формат исходника'),{status:422});
 const token=opaqueToken(),expiresAt=Date.now()+10*60*1000;await run("DELETE FROM settings WHERE `key` LIKE 'download:%' AND CAST(JSON_UNQUOTE(JSON_EXTRACT(value,'$.expiresAt')) AS UNSIGNED)<?",Date.now());await run('INSERT INTO settings(`key`,value) VALUES(?,?)','download:'+await tokenHash(token),JSON.stringify({course:doc,sourceFormat:format,expiresAt}));return {path:'/api/downloads/'+token,filename:'course-'+doc.id+(format==='source-zip'?'-source.zip':'.json'),expiresAt};
}
export async function issueQuestionDownload(courseId,body,{run,limit=5*1048576}){
 const invalid=()=>Object.assign(Error('Некорректный XLSX для скачивания'),{status:422});
 if(typeof body?.base64!=='string'||body.base64.length>Math.ceil(limit*4/3)+4||!/^[A-Za-z0-9+/]*={0,2}$/.test(body.base64)||typeof body.filename!=='string'||body.filename.length>200||!body.filename.endsWith('.xlsx')||/[\x00-\x1f/\\]/.test(body.filename))throw invalid();
 let binary;try{binary=atob(body.base64);}catch{throw invalid();}if(binary.length>limit||binary.slice(0,4)!=='PK\x03\x04')throw invalid();
 const token=opaqueToken(),expiresAt=Date.now()+10*60*1000;await run("DELETE FROM settings WHERE `key` LIKE 'download:%' AND CAST(JSON_UNQUOTE(JSON_EXTRACT(value,'$.expiresAt')) AS UNSIGNED)<?",Date.now());await run('INSERT INTO settings(`key`,value) VALUES(?,?)','download:'+await tokenHash(token),JSON.stringify({courseId,file:{filename:body.filename,base64:body.base64},expiresAt}));return {path:'/api/downloads/'+token,filename:body.filename,expiresAt};
}
export async function manageShare(courseId,method,body,{get,run}){
 const key='course-share:'+courseId,old=await get('SELECT value FROM settings WHERE `key`=?',key);let value=old?JSON.parse(old.value):null;
 if(method==='DELETE'){await run('DELETE FROM settings WHERE `key`=?',key);value=null;}
 if(method==='POST'&&(!value||body?.rotate)){const token=opaqueToken();value={courseId,token,hash:await tokenHash(token)};await run('INSERT INTO settings(`key`,value) VALUES(?,?) AS incoming ON DUPLICATE KEY UPDATE value=incoming.value',key,JSON.stringify(value));}
 return {enabled:!!value,path:value?'/view/'+value.token:null};
}
export async function publicRead(request,{get,readAsset,limit,deliverPackage,sourceDownload,mediaResponse}){
 const url=new URL(request.url),method=request.method,headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
 if(!['GET','HEAD'].includes(method))return json(405,{error:'Доступно только чтение'});
 const download=url.pathname.match(/^\/api\/downloads\/([a-f0-9]{64})$/);
 if(download){
  const ticket=await get('SELECT value FROM settings WHERE `key`=?','download:'+await tokenHash(download[1]));if(!ticket)return json(404,{error:'Ссылка скачивания недействительна'});const value=JSON.parse(ticket.value);if(value.expiresAt<Date.now())return json(410,{error:'Ссылка скачивания истекла. Создайте новую в конструкторе.'});
  const doc=value.course,row=await get("SELECT document,revision FROM courses WHERE id=? AND NOT EXISTS(SELECT 1 FROM settings WHERE `key`=CONCAT('archive:',courses.id))",value.courseId||doc?.id);if(!row)return json(404,{error:'Курс удалён'});
  if(value.delivery){if(row.revision!==value.revision)return json(409,{error:'Курс изменился. Создайте новую ссылку экспорта.'});try{return await deliverPackage(JSON.parse(row.document),value.delivery,{method,headers,preparedId:value.preparedId});}catch(e){return json(e.status||500,{error:e.message||'Не удалось собрать пакет'});}}
  if(value.file){headers['Content-Type']='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';headers['Content-Disposition']="attachment; filename=\"questions.xlsx\"; filename*=UTF-8''"+encodeURIComponent(value.file.filename);const bytes=Uint8Array.from(atob(value.file.base64),c=>c.charCodeAt(0));headers['Content-Length']=String(bytes.length);return new Response(method==='HEAD'?null:bytes,{headers});}
  return sourceDownload?sourceDownload(doc,{format:value.sourceFormat||'json',method,headers}):sourceResponse(doc,{get,readAsset},{format:value.sourceFormat||'json',method,headers});
 }
 const match=url.pathname.match(/^\/api\/public\/([a-f0-9]{64})(?:\/assets\/([a-f0-9-]{36}))?$/);if(!match)return json(404,{error:'Ссылка недействительна'});
 const share=await get("SELECT value FROM settings WHERE `key` LIKE 'course-share:%' AND JSON_UNQUOTE(JSON_EXTRACT(value,'$.hash'))=?",await tokenHash(match[1]));if(!share)return json(404,{error:'Доступ по этой ссылке отключён'});const shared=JSON.parse(share.value),course=await get("SELECT document FROM courses WHERE id=? AND NOT EXISTS(SELECT 1 FROM settings WHERE `key`=CONCAT('archive:',courses.id))",shared.courseId);if(!course)return json(404,{error:'Курс не найден'});const doc=JSON.parse(course.document),used=new Set(courseMediaEntries(doc).map(e=>e.holder[e.key]).filter(src=>src.startsWith('asset:')).map(src=>src.slice(6)));
 if(match[2]){if(!used.has(match[2]))return json(404,{error:'Материал не опубликован'});const asset=await get('SELECT * FROM assets WHERE id=? AND course_id=?',match[2],doc.id);if(!asset)return json(404,{error:'Материал не найден'});if(mediaResponse)return mediaResponse(asset,{...headers,...svgHeaders(asset.mime),...(asset.mime==='application/octet-stream'?{'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(asset.name)}:{})});const object=await readAsset(asset);if(!object)return json(404,{error:'Файл не найден'});return new Response(method==='HEAD'?null:object.body,{headers:{...headers,...svgHeaders(asset.mime),...(asset.mime==='application/octet-stream'?{'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(asset.name)}:{}),'Content-Type':asset.mime}});}
 for(const {holder,key}of courseMediaEntries(doc))if(holder[key].startsWith('asset:'))holder[key]='/api/public/'+match[1]+'/assets/'+holder[key].slice(6);doc.assets=doc.assets.filter(a=>used.has(a.id));return json(200,{course:doc});
}
