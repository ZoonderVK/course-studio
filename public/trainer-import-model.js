import {validateCourse} from './core.js?v=nested-lists-55';
import {trainerStockCatalog} from './trainer-stock-catalog.js';
export function trainerDocumentErrors(course){
 const errors=validateCourse(course);if(errors.length)return errors;
 if(course.kind!=='dialogue-trainer'||course.chapters.length!==1||course.chapters[0].blocks.length!==1||course.chapters[0].blocks[0].type!=='dialogue-trainer')return [{path:'course',message:'Нужен один диалоговый тренажёр: kind="dialogue-trainer", одна глава с одним блоком dialogue-trainer. Обычный курс загрузите в разделе «Мои курсы».'}];
 return [];
}
export function trainerPackageErrors(source){
 if(source?.format!=='course-studio'||source.version!==1||!Array.isArray(source.assets))return [{path:'source',message:'Нужен исходник format="course-studio", version=1, course и assets.'}];
 const errors=trainerDocumentErrors(source.course);if(errors.length)return errors;
 const metas=new Map(source.course.assets.map(a=>[a.id,a])),seen=new Set(),stock=new Set([...trainerStockCatalog.locations,...trainerStockCatalog.characters.flatMap(c=>c.emotions)].map(i=>i.sha256));
 for(const [i,item]of source.assets.entries()){
  const path='assets.'+i;if(!item||!metas.has(item.id)||seen.has(item.id)){errors.push({path,message:'Повтор или неизвестный материал'});continue;}seen.add(item.id);
  if(['stock','path','base64'].filter(key=>item[key]!==undefined).length!==1)errors.push({path,message:'Укажите ровно одно: stock, path или base64'});
  if(item.stock!==undefined&&(!stock.has(item.stock)||metas.get(item.id).mime!=='image/webp'||item.sha256!==undefined&&item.sha256!==item.stock))errors.push({path,message:'Неизвестный или повреждённый материал встроенного каталога'});
  if(item.path!==undefined&&(typeof item.path!=='string'||!item.path.startsWith('media/')||item.path.includes('\\')||item.path.split('/').some(p=>p==='..'||p==='.')))errors.push({path,message:'Недопустимый путь media/'});
  if(item.base64!==undefined&&(typeof item.base64!=='string'||!item.base64.length||! /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(item.base64)))errors.push({path,message:'Некорректный base64'});
 }
 if(seen.size!==metas.size)errors.push({path:'assets',message:'Нужны данные всех объявленных материалов'});return errors;
}
