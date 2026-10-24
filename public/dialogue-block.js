import {textElement} from './rich-text.js';
import {el} from './dom.js?v=nested-lists-55';
import {resolveMedia} from './media-viewer.js?v=nested-lists-55';
import {bindChapterDrag,reorderChapter} from './editor-ui.js?v=nested-lists-55';
import {DIALOGUE_LIMIT,newDialogueMessage,dialogueAuthor,dialogueInk} from './dialogue-model.js';
// One cleanup observer for all mounted conversations, including those inside hidden interactive panels.
const reveals=new Set();let lifecycle=null,scheduled=false;
function maintain(){scheduled=false;for(const entry of reveals){if(!entry.root.isConnected){entry.stop();reveals.delete(entry);}else entry.retry();}if(!reveals.size){lifecycle?.disconnect();lifecycle=null;}}
function observeLifecycle(entry){reveals.add(entry);if(lifecycle||typeof MutationObserver!=='function')return;lifecycle=new MutationObserver(()=>{if(!scheduled){scheduled=true;queueMicrotask(maintain);}});lifecycle.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});}
function revealMessages(root,rows){
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');if(reduced?.matches||typeof IntersectionObserver!=='function')return;
 const waiting=new Set(rows),visible=new Set();let timer=null,stopped=false;
 const eligible=row=>{const face=row.closest('.flip-card-face');return !face||face.classList.contains('flip-card-back')===face.closest('.flip-card').classList.contains('is-flipped');};
 const next=()=>{timer=null;if(stopped)return;const row=rows.find(r=>waiting.has(r)&&visible.has(r)&&eligible(r));if(!row)return;if(!root.isConnected){entry.stop();return;}waiting.delete(row);observer.unobserve(row);row.classList.remove('is-pending');if(waiting.size)timer=setTimeout(next,180);else entry.stop();};
 const observer=new IntersectionObserver(entries=>{for(const item of entries){if(item.isIntersecting)visible.add(item.target);else visible.delete(item.target);}if(!timer)next();},{threshold:0,rootMargin:'0px 0px -12px 0px'});
 const reducedChanged=()=>{if(reduced.matches)entry.stop();};
 const entry={root,retry(){if(!timer&&!stopped)next();},stop(){if(stopped)return;stopped=true;clearTimeout(timer);observer.disconnect();reduced?.removeEventListener?.('change',reducedChanged);for(const row of waiting)row.classList.remove('is-pending');waiting.clear();reveals.delete(entry);if(!reveals.size){lifecycle?.disconnect();lifecycle=null;}}};
 for(const row of rows){row.classList.add('is-pending');observer.observe(row);}reduced?.addEventListener?.('change',reducedChanged);observeLifecycle(entry);
}
function initials(name){return name.trim().split(/\s+/u).slice(0,2).map(word=>[...word][0]||'').join('').toUpperCase()||'•';}
function avatar(side,name){const root=el('span',{class:'dialogue-avatar','aria-hidden':'true'},initials(name));if(side.src){const image=el('img',{alt:'',decoding:'async',draggable:'false'});let resolved;const release=()=>{resolved?.release();resolved=null;};image.addEventListener('load',()=>{root.replaceChildren(image);release();});image.addEventListener('error',release);resolveMedia(side.src).then(result=>{resolved=result;image.src=result.url;}).catch(()=>{});}return root;}

export function renderDialogue(content,options={}){
 const root=el('div',{class:'dialogue-block'+(options.editing?' is-editing':''),'aria-label':'Диалог'}),list=el('div',{class:'dialogue-messages',role:'list','aria-label':'Реплики диалога'}),changed=options.onDialogueEdit||options.onAccordionEdit||(()=>{}),input=options.onDialogueInput||(()=>{}),rows=[];
 const prefix=options.pathPrefix?options.pathPrefix+'.':'';
 const control=(label,text,fn,disabled=false)=>el('button',{type:'button',class:'dialogue-tool','aria-label':label,title:label,...(disabled?{disabled:''}:{}),onclick:fn},text);
 content.messages.forEach((message,index)=>{const side=content[message.side],name=dialogueAuthor(content,message),row=el('div',{class:'dialogue-message is-'+message.side,role:'listitem','data-message-id':message.id}),bubble=el('div',{class:'dialogue-bubble'}),portrait=side.showAvatar?avatar(side,name):null;if(side.color)row.style.setProperty('--dialogue-fill',side.color);const ink=options.dialogueTextColor||(side.color?dialogueInk(side.color):null);if(ink)row.style.setProperty('--dialogue-ink',ink);
  const field=(key,value,label)=>{const node=textElement(key==='author'?'span':'div',value,message.rich?.[key],prefix+'messages.'+index+'.'+key,options.editing);if(options.editing){node.classList.add('dialogue-editable');node.setAttribute('aria-label',label);node.setAttribute('aria-multiline',String(key==='body'));node.addEventListener('input',()=>{const plain=node.innerText.replace(/\r/g,''),value=(key==='author'?plain.replace(/\n/g,' '):plain).slice(0,key==='author'?120:100000);if(value!==plain)node.textContent=value;message[key]=value;if(key==='author'&&portrait&&!side.src)portrait.textContent=initials(value);input(message.id,key);});if(key==='author')node.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();node.blur();}});}return node;};
  const author=field('author',name,'Автор реплики '+(index+1));author.classList.add('dialogue-author');const body=field('body',message.body,'Текст реплики '+(index+1));body.classList.add('dialogue-text');bubble.append(author,body);
  if(options.editing){const move=delta=>{[content.messages[index],content.messages[index+delta]]=[content.messages[index+delta],content.messages[index]];changed();};bubble.append(el('div',{class:'dialogue-author-tools'},el('button',{type:'button',class:'dialogue-tool dialogue-drag','aria-label':'Перетащить реплику '+(index+1),'aria-pressed':'false',title:'Перетащить реплику'},'⋮⋮'),control('Поднять реплику '+(index+1),'↑',()=>move(-1),index===0),control('Опустить реплику '+(index+1),'↓',()=>move(1),index===content.messages.length-1),control('Удалить реплику '+(index+1),'×',()=>{content.messages.splice(index,1);changed();},content.messages.length===1)));}
  if(portrait)row.append(portrait);row.append(bubble);list.append(row);rows.push(row);
 });root.append(list);
 if(options.editing){root.append(el('div',{class:'dialogue-add-actions'},...['left','right'].map(side=>control(side==='left'?'Добавить вопрос':'Добавить ответ',side==='left'?'+ Добавить вопрос':'+ Добавить ответ',()=>{content.messages.push(newDialogueMessage(side));changed();},content.messages.length>=DIALOGUE_LIMIT))));bindChapterDrag(list,(source,target,placement)=>{if(reorderChapter(content.messages,source,target,placement))changed();},{rowSelector:'.dialogue-message',handleSelector:'.dialogue-drag',idKey:'messageId',directChildren:true,scrollElement:options.scrollElement});}
 else queueMicrotask(()=>{if(root.isConnected)revealMessages(root,rows);});return root;
}
