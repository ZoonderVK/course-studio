import {open} from 'node:fs/promises';
import {basename} from 'node:path';
import {readSourceFile, SOURCE_LIMIT} from '../../public/source-import.js';

import {trainerPackageErrors} from '../../public/trainer-import-model.js';
import {trainerWarnings} from '../../public/trainer-model.js';

function checkTrainer(bytes){
 const source=JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));
 const details=trainerPackageErrors(source);
 if(details.length)throw Object.assign(Error('Invalid trainer'),{details});
 if(source.assets.some(item=>item.path!==undefined))throw Error('Для trainer.json используйте stock или base64. Пути media/ доступны только в ZIP.');
 const content=source.course.chapters[0].blocks[0].content;
 for(const warning of trainerWarnings(content))console.warn(warning);
 console.log('Проверена структура тренажёра · сцен: '+content.cards.length);
}

async function main(path,trainer) {
 if(!path)throw Error('Usage: node check-course.mjs <course.json|course.zip> or --trainer trainer.json');
 const handle=await open(path,'r');
 try{
  const {size}=await handle.stat();
  if(size>Math.ceil(SOURCE_LIMIT*1.4))throw Error('Исходник превышает лимит проверочной утилиты.');
  if(trainer)return checkTrainer(await handle.readFile());
  const result=await readSourceFile(new File([await handle.readFile()],basename(path)));
  if(result.course.kind)throw Error('Нужен обычный курс, без kind отдельного тренажёра.');
  console.log(`Проверено: ${result.course.title} · глав: ${result.course.chapters.length} · файлов: ${result.files.size}`);
 }finally{
  await handle.close();
 }
}

try{
 const trainer=process.argv[2]==='--trainer';
 await main(process.argv[trainer?3:2],trainer);
}catch(error){
 console.error(error.details?.map(issue=>`${issue.path}: ${issue.message}`).join('\n')||error.message);
 process.exitCode=1;
}
