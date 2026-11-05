import {fileURLToPath} from 'node:url';
import {trainerStockCatalog} from '../../public/trainer-stock-catalog.js';
const images=[...trainerStockCatalog.locations,...trainerStockCatalog.characters.flatMap(c=>c.emotions)];
const resources=new Map(images.map(image=>[image.sha256,{...image,path:fileURLToPath(new URL('../../public'+image.src,import.meta.url))}]));
// Input selects an exact catalogue digest, never a filesystem path or a remote URL.
export const trainerStockSource=digest=>typeof digest==='string'?resources.get(digest):undefined;
