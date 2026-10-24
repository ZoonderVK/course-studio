import {inheritTextProtection} from './text-protection.js';
import {el} from './dom.js?v=nested-lists-55';
let popup=null;
export function openClarification(anchor,text,{hover=false}={}){
 if(popup?.anchor===anchor){if(!hover){popup.pin();popup.dialog.focus?.();}return popup.dialog;}
 popup?.close();const id='note-'+crypto.randomUUID(),heading=el('strong',{id},'Уточнение'),dialog=el('div',{class:'rich-note-popup',role:'dialog','aria-labelledby':id,tabindex:'-1'},el('div',{class:'rich-note-popup-head'},heading,el('button',{type:'button','aria-label':'Закрыть уточнение',onclick:()=>close()},'×')),el('div',{class:'rich-note-popup-text'},text));
 const releaseTextProtection=inheritTextProtection(dialog,anchor);
 let timer,observer,closed=false;const description=anchor.getAttribute('aria-describedby');anchor.setAttribute('aria-describedby',id);
 const position=()=>{const rect=anchor.getBoundingClientRect(),width=Math.min(360,window.innerWidth-24);dialog.style.width=width+'px';dialog.style.left=Math.max(12,Math.min(rect.left,window.innerWidth-width-12))+'px';dialog.style.top=Math.max(12,Math.min(rect.bottom+10,window.innerHeight-dialog.offsetHeight-12))+'px';};
 const outside=event=>{if(!dialog.contains(event.target)&&!anchor.contains(event.target))close();},key=event=>{if(event.key==='Escape'){event.preventDefault();close(true);}};
 function close(focus=false){if(closed)return;closed=true;releaseTextProtection();clearTimeout(timer);observer?.disconnect();document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key);window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);if(description)anchor.setAttribute('aria-describedby',description);else anchor.removeAttribute('aria-describedby');dialog.remove();if(focus&&anchor.isConnected)anchor.focus({preventScroll:true});if(popup?.dialog===dialog)popup=null;}
 (anchor.closest('dialog')||document.body).append(dialog);popup={anchor,dialog,close,pin:()=>{hover=false;clearTimeout(timer);}};position();
 document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key);window.addEventListener('resize',position);window.addEventListener('scroll',position,true);
 dialog.addEventListener('pointerenter',()=>clearTimeout(timer));dialog.addEventListener('pointerleave',()=>{if(hover)timer=setTimeout(close,180);});anchor.addEventListener('pointerleave',()=>{if(hover)timer=setTimeout(close,180);},{once:true});
 if(typeof MutationObserver==='function'){observer=new MutationObserver(()=>{if(!anchor.isConnected)close();});observer.observe(document.body,{childList:true,subtree:true});}return dialog;
}
export function richRun(run,{editing=false}={}){
 const marks=run.marks;let node=el('span',{},run.text);if(marks.color)node.style.color=marks.color;if(marks.highlight)node.style.backgroundColor=marks.highlight;
 if(marks.bold)node=el('strong',{},node);if(marks.italic)node=el('em',{},node);if(marks.underline)node=el('u',{},node);if(marks.strike)node=el('s',{},node);if(marks.vertical)node=el(marks.vertical,{},node);
 if(marks.link){const link=el('a',{href:marks.link,target:'_blank',rel:'noopener noreferrer',class:'rich-external-link'},node);if(editing)link.addEventListener('click',event=>event.preventDefault());else link.addEventListener('click',event=>event.stopPropagation());node=link;}
 if(marks.note){const trigger=el('span',{'data-rich-note':marks.note,class:'rich-note-trigger',...(editing?{}:{role:'button',tabindex:'0','aria-label':'Уточнение: '+run.text})},node);
  trigger.addEventListener('click',event=>{if(editing&&window.getSelection?.()?.isCollapsed===false)return;if(!editing)event.preventDefault();event.stopPropagation();openClarification(trigger,trigger.getAttribute('data-rich-note'));});
  trigger.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')openClarification(trigger,trigger.getAttribute('data-rich-note'),{hover:true});});
  if(!editing)trigger.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();openClarification(trigger,trigger.getAttribute('data-rich-note'));}});node=trigger;
 }
 if(marks.spoiler){const text=el('span',{class:'rich-spoiler-text'},node),spoiler=el('span',{'data-rich-spoiler':String(marks.spoiler),class:'rich-spoiler'+(editing?' is-author':''),...(editing?{}:{role:'button',tabindex:'0','aria-label':'Показать скрытый текст','aria-expanded':'false'})},text);
  if(!editing){text.setAttribute('aria-hidden','true');text.inert=true;const reveal=event=>{if(spoiler.classList.contains('is-revealed'))return;event.preventDefault();event.stopPropagation();const group=typeof marks.spoiler==='string'?[...(spoiler.closest('[data-rich-path]')||document).querySelectorAll('[data-rich-spoiler]')].filter(n=>n.getAttribute('data-rich-spoiler')===marks.spoiler):[spoiler];for(const item of group){item.classList.add('is-revealed');item.setAttribute('aria-expanded','true');item.setAttribute('aria-label','Текст раскрыт');item.firstChild.removeAttribute('aria-hidden');item.firstChild.inert=false;}};spoiler.addEventListener('click',reveal);spoiler.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')reveal(event);});}node=spoiler;
 }return node;
}
