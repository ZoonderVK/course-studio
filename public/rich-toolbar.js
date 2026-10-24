import {el} from './dom.js?v=nested-lists-55';
export const richShortcuts={bold:['KeyB',false,'B'],italic:['KeyI',false,'I'],underline:['KeyU',false,'U'],link:['KeyK',false,'K'],left:['KeyL',true,'L'],center:['KeyE',true,'E'],right:['KeyR',true,'R'],justify:['KeyJ',true,'J']};
export function shortcutLabel(action){const item=richShortcuts[action];return item?'Ctrl / ⌘ + '+(item[1]?'Shift + ':'')+item[2]:'';}
export function shortcutAction(event){if(!(event.ctrlKey||event.metaKey)||event.altKey)return null;return Object.entries(richShortcuts).find(([,item])=>event.code===item[0]&&!!event.shiftKey===item[1])?.[0]||null;}
export function attachRichTooltips(toolbar){
 let popup=null,anchor=null;const hide=()=>{popup?.remove();popup=null;if(anchor)anchor.removeAttribute('aria-describedby');anchor=null;};
 function show(target){const control=target.closest?.('[data-tooltip],button[title],label[title]');if(!control||!toolbar.contains(control)||control.disabled)return;if(control===anchor)return;hide();anchor=control;
  const title=control.dataset.tooltip||control.title,shortcut=control.dataset.shortcut;popup=el('div',{class:'rich-toolbar-tooltip',role:'tooltip',id:'rich-toolbar-tooltip'},el('span',{},title),shortcut?el('kbd',{},shortcut):null);document.body.append(popup);control.setAttribute('aria-describedby',popup.id);
  const rect=control.getBoundingClientRect(),box=popup.getBoundingClientRect();popup.style.left=Math.max(8,Math.min(window.innerWidth-box.width-8,rect.left+(rect.width-box.width)/2))+'px';popup.style.top=(rect.bottom+box.height+12<window.innerHeight?rect.bottom+8:Math.max(8,rect.top-box.height-8))+'px';
 }
 const over=e=>show(e.target),leave=e=>{if(!e.relatedTarget||!toolbar.contains(e.relatedTarget))hide();},key=e=>{if(e.key==='Escape')hide();};
 toolbar.addEventListener('pointerover',over);toolbar.addEventListener('pointerleave',hide);toolbar.addEventListener('focusin',over);toolbar.addEventListener('focusout',leave);toolbar.addEventListener('pointerdown',hide);document.addEventListener('keydown',key);window.addEventListener('scroll',hide,true);
 return()=>{hide();toolbar.removeEventListener('pointerover',over);toolbar.removeEventListener('pointerleave',hide);toolbar.removeEventListener('focusin',over);toolbar.removeEventListener('focusout',leave);toolbar.removeEventListener('pointerdown',hide);document.removeEventListener('keydown',key);window.removeEventListener('scroll',hide,true);};
}
