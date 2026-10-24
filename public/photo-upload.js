import {newPhoto} from './core.js?v=nested-lists-55';
export function photoUploadCapacity(content,carousel){return carousel?100-content.items.length+content.items.filter(i=>!i.src).length:content.items.length;}
export async function uploadPhotos({files,content,carousel,upload,onAsset,onChange,onProgress,isCurrent=()=>true}){
 if(files.length>photoUploadCapacity(content,carousel))throw Error(carousel?'В карусели может быть до 100 изображений.':'Для этого ряда выберите не больше '+content.items.length+' изображений.');
 const result={success:0,errors:[],cancelled:false};
 for(const [index,file]of files.entries()){
  if(!isCurrent()){result.cancelled=true;break;}onProgress?.(index+1,files.length);
  try{
   const asset=await upload(file);if(!isCurrent()){result.cancelled=true;break;}onAsset(asset);
   const item=carousel?(content.items.find(i=>!i.src)||null):content.items[index];
   if(item){item.src='asset:'+asset.id;item.alt=file.name;}else content.items.push({...newPhoto(),src:'asset:'+asset.id,alt:file.name});
   result.success++;onChange();
  }catch(error){result.errors.push(file.name+': '+error.message);}
 }
 return result;
}
