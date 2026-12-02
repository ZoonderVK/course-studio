import {open} from 'node:fs/promises';
import {basename} from 'node:path';
import {readSourceFile, SOURCE_LIMIT} from '../../public/source-import.js';

async function main(path) {
 if(!path)throw Error('Usage: node check-course.mjs <course.json|course.zip>');
 const handle=await open(path,'r');
 try{
  const {size}=await handle.stat();
  if(size>Math.ceil(SOURCE_LIMIT*1.4))throw Error('Исходник превышает лимит проверочной утилиты.');
  const result=await readSourceFile(new File([await handle.readFile()],basename(path)));
  if(result.course.kind)throw Error('Нужен обычный курс, без kind отдельного тренажёра.');
  console.log(`Проверено: ${result.course.title} · глав: ${result.course.chapters.length} · файлов: ${result.files.size}`);
 }finally{
  await handle.close();
 }
}

try{
 await main(process.argv[2]);
}catch(error){
 console.error(error.details?.map(issue=>`${issue.path}: ${issue.message}`).join('\n')||error.message);
 process.exitCode=1;
}
