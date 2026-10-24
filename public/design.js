import {designDefaults,texturePresets} from './core.js?v=nested-lists-55';
import {el} from './dom.js?v=nested-lists-55';
import {resolveMedia} from './media-viewer.js?v=nested-lists-55';
export const surfaceColor=(color,opacity=100)=>color+Math.round(opacity/100*255).toString(16).padStart(2,'0');
export function blockAppearance(block){if(['accordion','tabs'].includes(block.type))return {surfaceOpacity:100,...block.style};return ['bleed','hero'].includes(block.content?.layout)&&block.type==='image'?{widthMode:'full',padding:0,radius:0,borderWidth:0,shadow:'none',...block.style}:block.style;}
export function applyPageBackground(node,theme){
 for(const old of node.querySelectorAll('.course-texture'))old.remove();node.classList.remove('has-course-texture');node.style.backgroundImage='none';
 const t={...designDefaults,...theme};node.style.backgroundColor=t.background;
 if(t.backgroundMode==='gradient')node.style.backgroundImage=`linear-gradient(${t.gradientAngle}deg,${t.background},${t.gradientColor})`;
 if(t.backgroundMode!=='texture')return;
 const layer=el('div',{class:'course-texture','aria-hidden':'true',style:{opacity:t.textureOpacity/100,backgroundRepeat:t.textureRepeat,backgroundSize:t.textureSize+'px'}});node.prepend(layer);node.classList.add('has-course-texture');
 if(t.texturePreset!=='custom'&&Object.hasOwn(texturePresets,t.texturePreset)){layer.style.backgroundImage=`url("/textures/${t.texturePreset}.svg")`;return;}
 if(!t.textureSrc)return;
 resolveMedia(t.textureSrc).then(resource=>{
  if(!layer.isConnected){resource.release();return;}
  layer.style.backgroundImage='url('+JSON.stringify(resource.url)+')';
  if(typeof MutationObserver==='function'){const observer=new MutationObserver(()=>{if(!layer.isConnected){resource.release();observer.disconnect();}});observer.observe(document.body,{childList:true,subtree:true});}
 }).catch(()=>{layer.dataset.failed='true';});
}
