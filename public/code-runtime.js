import {createDebugSequence} from './debug-keyboard.js';
// This function is serialized into hosted srcdoc; it must have no module dependencies.
export function bootCodeSandbox(keyFactory){
 let channel,configured=false;
 addEventListener('message',function receive(event){
  if(configured||event.source!==parent||event.data?.type!=='course-studio:render'||typeof event.data.channel!=='string')return;
  configured=true;channel=event.data.channel;const {html='',css='',js=''}=event.data;
  // Accept complete style/script wrappers pasted from portal snippets too.
  const send=(type,detail={})=>parent.postMessage({type,channel,...detail},'*');
  globalThis.CourseStudio=Object.freeze({complete(){send('course-studio:complete');}});
  const unwrap=(value,tag)=>String(value).replace(new RegExp('<\\/?'+tag+'\\b[^>]*>','gi'),'');
  document.open();document.write(String(html));document.close();
  if(!document.head)document.documentElement.prepend(document.createElement('head'));
  const base=document.createElement('style');base.textContent='html{min-height:0}body{margin:0;display:flow-root;min-height:0;overflow-wrap:anywhere}img,video{max-width:100%}';document.head.prepend(base);
  const style=document.createElement('style');style.textContent=unwrap(css,'style');document.head.append(style);
  if(event.data.protectText===true){
   document.documentElement.setAttribute('data-copy-protected','true');const protection=document.createElement('style');protection.textContent='html[data-copy-protected],html[data-copy-protected] *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none}html[data-copy-protected] input,html[data-copy-protected] textarea,html[data-copy-protected] [contenteditable=true]{-webkit-user-select:text!important;user-select:text!important}';document.head.append(protection);
   const input=target=>!!target?.closest?.('input,textarea,[contenteditable=true]'),stop=e=>{e.preventDefault();e.stopImmediatePropagation();};
   for(const type of ['copy','cut'])document.addEventListener(type,e=>{try{e.clipboardData?.setData('text/plain','');}catch{}stop(e);},true);
   for(const type of ['selectstart','contextmenu'])document.addEventListener(type,e=>{if(!input(e.target))stop(e);},true);
   document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&(['c','x','insert'].includes(e.key.toLowerCase())||e.key.toLowerCase()==='a'&&!input(e.target)))stop(e);},true);
  }
  if(typeof keyFactory==='function')document.addEventListener('keydown',keyFactory({onMatch:()=>send('course-studio:debug-toggle')}),true);
  addEventListener('error',()=>send('course-studio:code-error',{message:'Ошибка в пользовательском коде. Проверьте JavaScript и внешние ресурсы.'}));
  const script=document.createElement('script');script.textContent=unwrap(js,'script');document.body.append(script);
  let queued=false,lastHeight=0;
  function measure(){queued=false;const body=document.body;if(!body)return;
   // Body rect includes normal flow and margins, but never the iframe viewport's minimum height.
   let bottom=body.getBoundingClientRect().bottom+scrollY;
   for(const child of body.children){if(['SCRIPT','STYLE'].includes(child.tagName))continue;const rect=child.getBoundingClientRect();bottom=Math.max(bottom,rect.bottom+scrollY);}
   const height=Math.max(100,Math.min(30000,Math.ceil(bottom+parseFloat(getComputedStyle(body).marginBottom||0))));
   if(height!==lastHeight){lastHeight=height;send('course-studio:resize',{height});}
  }
  const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(measure);}};
  new ResizeObserver(schedule).observe(document.body);
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true});
  addEventListener('resize',schedule);document.addEventListener('load',schedule,true);document.fonts?.ready.then(schedule);schedule();
 });
 parent.postMessage({type:'course-studio:ready'},'*');
}
export const sandboxSource=()=>`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><script>(${bootCodeSandbox.toString()})(${createDebugSequence.toString()})<\/script></body></html>`;
export function applyCodeMessage(frame,event,channel,autoHeight,onComplete,onDebug){
 if(event.source!==frame.contentWindow||event.data?.channel!==channel)return false;
 if(event.data.type==='course-studio:debug-toggle'){if(typeof onDebug!=='function')return false;onDebug();return true;}
 if(event.data.type==='course-studio:complete'){if(typeof onComplete!=='function')return false;onComplete();return true;}
 if(event.data.type!=='course-studio:resize'||!autoHeight||typeof event.data.height!=='number'||!Number.isFinite(event.data.height))return false;
 frame.style.height=Math.max(100,Math.min(30000,Math.ceil(event.data.height)))+'px';return true;
}
