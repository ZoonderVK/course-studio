import {unzipSync,strFromU8} from './vendor/fflate.js';
import {validateCourse,newCourse,copyCourseDocument,remapCourseMedia} from './core.js?v=nested-lists-55';
export const SOURCE_LIMIT=256*1024*1024;
import {sha256Hex as sha256} from './source-digest.js';
export async function readSourceFile(file,{maxBytes=SOURCE_LIMIT,onProgress=()=>{}}={}){
 if(file.size>Math.ceil(maxBytes*1.4))throw Error('Пакет слишком большой. Максимум 256 МБ файлов в исходнике.');onProgress('Читаем исходник…');const bytes=new Uint8Array(await file.arrayBuffer());let data,archive=null;
 try{if(bytes[0]===80&&bytes[1]===75){let expanded=0,count=0;const names=new Set();archive=unzipSync(bytes,{filter:entry=>{if(++count>1100||entry.originalSize<0||(expanded+=entry.originalSize)>maxBytes)throw Error('ZIP превышает лимит распакованного исходника (256 МБ / 1100 файлов).');if(names.has(entry.name)||entry.name.startsWith('/')||entry.name.includes('\\')||entry.name.split('/').some(p=>p==='..'||p==='.')||/[\x00-\x1f]/.test(entry.name))throw Error('Недопустимый или повторяющийся путь в ZIP.');names.add(entry.name);return true;}});if(!archive['course.json'])throw Error('В ZIP нужен файл course.json в корне. SCORM/HTML ZIP не является исходником конструктора.');data=JSON.parse(strFromU8(archive['course.json']).replace(/^\uFEFF/,''));}else data=JSON.parse(strFromU8(bytes).replace(/^\uFEFF/,''));}catch(e){throw Error(e instanceof SyntaxError?'Файл содержит некорректный JSON. Попросите ИИ исправить синтаксис.':e.message);}
 if(!data||typeof data!=='object'||data.format!=='course-studio'||data.version!==1||!Array.isArray(data.assets))throw Error('Нужен исходник Course Studio: format="course-studio", version=1, course и assets. Файл инструкции для ИИ сюда загружать не нужно.');
 const errors=validateCourse(data.course);if(errors.length)throw Object.assign(Error('Проверьте структуру курса:\n'+errors.slice(0,12).map(e=>e.path+': '+e.message).join('\n')),{details:errors});
 const files=new Map(),meta=new Map(data.course.assets.map(a=>[a.id,a]));let total=0;for(const [i,a]of data.assets.entries()){
  onProgress(`Проверяем материал ${i+1} из ${data.assets.length}…`);if(!a||!meta.has(a.id)||files.has(a.id))throw Error('Материал не объявлен в course.assets или повторяется: '+a?.id);
  let value;if(archive&&typeof a.path==='string'){if(!a.path.startsWith('media/')||!archive[a.path])throw Error('В ZIP отсутствует файл материала: '+a.path);value=archive[a.path];}else if(typeof a.base64==='string'){if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(a.base64))throw Error('Некорректный base64: '+meta.get(a.id).name);try{value=Uint8Array.from(atob(a.base64),c=>c.charCodeAt(0));}catch{throw Error('Не удалось прочитать материал '+meta.get(a.id).name);}}else throw Error('Для материала '+meta.get(a.id).name+' нужны base64 или path внутри ZIP.');
  total+=value.length;if(total>maxBytes)throw Error('Распакованные материалы превышают 256 МБ.');if(a.sha256!==undefined&&(!/^[a-f0-9]{64}$/.test(a.sha256)||await sha256(value)!==a.sha256))throw Error('Нарушена целостность файла «'+meta.get(a.id).name+'». Повторите экспорт/загрузку.');files.set(a.id,value);
 }
 for(const a of data.course.assets)if(!files.has(a.id))throw Error('В пакете нет данных для материала «'+a.name+'».');
 return {course:data.course,files,totalBytes:total,format:archive?'zip':'json'};
}
// Upload separately so restoration is not constrained by a single base64 HTTP request.
export async function restoreSource(prepared,{create,upload,save,discard,onProgress=()=>{},maxAssetBytes=Infinity,maxTotalBytes=Infinity}){
 if(prepared.totalBytes>maxTotalBytes)throw Error('Библиотека исходника превышает лимит материалов на курс в этой установке ('+(maxTotalBytes/1024/1024)+' МБ).');
 for(const a of prepared.course.assets)if(prepared.files.get(a.id).length>maxAssetBytes)throw Error('Файл «'+a.name+'» превышает лимит одного материала в этой установке.');
 let record;try{
  const draft=newCourse(prepared.course.title,prepared.course.mode);record=await create(draft);const newId=record.course.id,map=new Map(),uploaded=[];let index=0;
  for(const meta of prepared.course.assets){onProgress(`Восстанавливаем библиотеку: ${++index} / ${prepared.course.assets.length} · ${meta.name}`);const asset=await upload(newId,meta,prepared.files.get(meta.id));map.set(meta.id,asset.id);uploaded.push(asset);}
  const {course,assetMap}=copyCourseDocument(prepared.course),secondMap=new Map([...assetMap].map(([oldId,copiedId])=>[copiedId,map.get(oldId)]));course.id=newId;course.title=prepared.course.title;if(prepared.course.exportSettings)course.exportSettings=structuredClone(prepared.course.exportSettings);remapCourseMedia(course,secondMap);course.assets=prepared.course.assets.map(meta=>{const item=uploaded.find(a=>a.id===map.get(meta.id));return {id:item.id,name:item.name,mime:item.mime};});const errors=validateCourse(course);if(errors.length)throw Error(errors[0].path+': '+errors[0].message);onProgress('Сохраняем курс и связи…');await save(newId,course,record.revision);return newId;
 }catch(error){if(record){try{await discard(record.course.id,record.revision);}catch{error.message+=' Незавершённый черновик остался в списке курсов; его можно удалить.';}}throw error;}
}
