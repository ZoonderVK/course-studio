import {trainerStockCatalog} from './trainer-stock-catalog.js';
export {trainerStockCatalog};
// Selected stock is copied through the normal authenticated media upload, so edits,
// source roundtrips and offline exports follow the existing asset contract.
export async function importTrainerStock(content,kind,stockId,{upload,fetcher=globalThis.fetch.bind(globalThis),maxImageBytes=25*1048576,onProgress=()=>{}}){
 const list=kind==='character'?trainerStockCatalog.characters:kind==='location'?trainerStockCatalog.locations:null;
 const entry=list?.find(e=>e.id===stockId);if(!entry)throw Error('Материал не найден в стоковой библиотеке');
 if(kind==='character'&&content.characters.length>=200||kind==='location'&&content.backgrounds.length>=500)throw Error('Достигнут лимит библиотеки тренажёра');
 const images=kind==='character'?entry.emotions:[entry],saved=[];
 for(const [i,image]of images.entries()){
  if(image.bytes>maxImageBytes)throw Error('Размер изображения превышает лимит загрузки');
  onProgress(`Добавляем ${entry.name}: ${i+1} / ${images.length}`);
  const response=await fetcher(image.src);if(!response.ok)throw Error('Не удалось загрузить стоковое изображение');
  const blob=await response.blob();if(blob.size!==image.bytes||blob.size>maxImageBytes)throw Error('Стоковое изображение повреждено');
  const bytes=await blob.arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',bytes),hex=[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('');if(hex!==image.sha256)throw Error('Контрольная сумма стокового изображения не совпадает');
  const src=await upload(new File([bytes],(kind==='character'?entry.name+' — ':'')+image.name+'.webp',{type:'image/webp'}));saved.push({id:crypto.randomUUID(),name:image.name,src});
 }
 if(kind==='character'){const person={id:crypto.randomUUID(),name:entry.name,emotions:saved};content.characters.push(person);return person;}
 const location={id:crypto.randomUUID(),name:entry.name,src:saved[0].src};content.backgrounds.push(location);return location;
}
