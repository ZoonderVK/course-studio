import {courseButtonColors} from './course-buttons-model.js';
import {el,removeDialog} from './dom.js?v=nested-lists-55';
import {resolveMedia} from './media-viewer.js?v=nested-lists-55';
import {safeExternal,shadows} from './core.js?v=nested-lists-55';

function appearanceFor(item,theme){
 const a=item.appearance,colors=courseButtonColors(a,theme),shadow=shadows[a.shadow==='theme'?theme.shadow:a.shadow];
 return {
  '--action-background':colors.background,'--action-ink':colors.text,
  '--action-radius':(a.radius??theme.radius)+'px','--action-shadow':shadow==='none'?'0 0 0 transparent':shadow,
  '--action-hover-background':colors.hoverBackground,'--action-hover-ink':colors.hoverText
 };
}

function openHint(trigger,item,renderHint){
 const title=item.hint.title||'Подсказка';
 const dialog=el('dialog',{class:'course-button-hint','aria-label':title});
 const close=el('button',{class:'course-hint-close',type:'button','aria-label':'Закрыть подсказку',onclick:()=>dialog.close()},'×');
 dialog.append(el('div',{class:'course-hint-header'},el('h2',{},title),close),renderHint(item.hint));
 dialog.addEventListener('close',()=>{removeDialog(dialog);if(trigger.isConnected)trigger.focus({preventScroll:true});},{once:true});
 trigger.closest('.course-block').append(dialog);
 dialog.showModal();
 close.focus();
}

export function renderCourseButtons(content,{theme,editing,course,chapterIndex,onNavigate,progress,onVisit,continued,renderHint,onEditHint}){
 const row=el('div',{class:'course-button-row'}),message=el('p',{class:'course-button-message',role:'status',hidden:''});
 const continuation=[];
 for(const item of content.buttons){
  if(item.action==='continue'&&continued&&!editing)continue;
  const isLink=!editing&&item.action==='link'&&safeExternal(item.url);
  const target=item.action==='chapter'?course?.chapters.findIndex(ch=>ch.id===item.chapterId):-1;
  const button=el(isLink?'a':'button',{
   ...(isLink?{href:item.url,target:'_blank',rel:'noopener noreferrer'}:{type:'button'}),
   class:'course-action-button'+(item.image?' course-action-image':''),
   'data-hover-effect':item.appearance.hoverEffect,'data-item-id':item.id,
   'data-hover-image':'false',
   ...(item.action==='hint'?{'aria-haspopup':'dialog'}:{}),
   style:appearanceFor(item,theme)
  });
  if(item.image){
   button.setAttribute('aria-label',item.label);
   const img=el('img',{alt:''});
   resolveMedia(item.image).then(({url})=>{img.src=url;});
   img.addEventListener('error',()=>{
    button.classList.remove('course-action-image');
    button.replaceChildren(item.label);
   },{once:true});
   const hover=item.hoverImage?el('img',{class:'course-action-hover-image',alt:''}):null;
   if(hover){
    hover.addEventListener('load',()=>{button.dataset.hoverImage='true';},{once:true});
    resolveMedia(item.hoverImage).then(({url})=>{hover.src=url;});
   }
   hover?.addEventListener('error',()=>{button.dataset.hoverImage='false';hover.remove();},{once:true});
   button.append(img,hover);
  }else button.append(item.label);
  if(item.action==='continue')continuation.push(button);
  if(!isLink)button.addEventListener('click',()=>{
   if(item.action==='hint'){if(editing&&onEditHint)onEditHint(item,button);else openHint(button,item,renderHint);return;}
   if(editing)return;
   if(item.action==='continue'){
    for(const alternative of continuation)alternative.hidden=true;
    onVisit?.(0);
   }else if(item.action==='chapter'&&target>=0&&onNavigate&&target===chapterIndex+1){
    onNavigate(target,{complete:true});
    if(progress&&progress.current!==target){
     message.hidden=false;
     message.textContent='Изучите обязательные материалы, чтобы открыть следующую главу.';
    }
   }else if(item.action==='chapter'&&target>=0&&(!progress||progress.canOpen(target)))onNavigate?.(target);
   else{
    message.hidden=false;
    message.textContent=item.action==='chapter'?'Эта глава пока недоступна.':'Для кнопки пока не указана ссылка.';
   }
  });
  row.append(button);
 }
 return el('div',{class:'course-button-content'},row,message);
}
