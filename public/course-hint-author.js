import {el} from './dom.js?v=nested-lists-55';
import {applyTheme,renderAccordionParts} from './renderer.js?v=nested-lists-55';
import {attachInlineEditor} from './inline-editor.js?v=nested-lists-55';
import {contentTarget} from './core.js?v=nested-lists-55';

export function openHintAuthor({lookup,trigger,onChange,onSettings,onClose,historyControls,applyHistory}){
 const initial=lookup();
 if(!initial)return null;

 const modal=el('dialog',{class:'course-button-hint hint-author-editor','aria-label':'Редактор подсказки','data-block-id':initial.block.id});
 const title=el('input',{class:'input',type:'text',maxlength:'500','aria-label':'Название подсказки'});
 const close=el('button',{class:'course-hint-close',type:'button','aria-label':'Закрыть подсказку',onclick:()=>modal.close()},'×');
 const content=el('div',{class:'hint-author-content'});
 const controls=el('div',{class:'hint-author-toolbar'});
 const editor=attachInlineEditor(content,(_,path,rich,plain,{group}={})=>{
  const current=lookup();
  const target=current&&contentTarget(current.block.content,path);
  if(!target)return;
  target.holder[target.key]=plain;
  target.holder.rich||={};
  target.holder.rich[target.key]=rich;
  onChange(group?current.block.id+':'+path:null);
 },{variables:()=>lookup()?.doc.variables||[]});
 const history=historyControls();
 editor.toolbar.append(history);controls.append(editor.toolbar);

 function partNode(id){
  return [...content.querySelectorAll('.accordion-part[data-part-id]')].find(node=>node.dataset.partId===id);
 }

 function focusPart(id,{settings=false}={}){
  const node=partNode(id);
  const target=(settings?node?.querySelector('[aria-label="Настроить фрагмент"]'):node?.querySelector('[contenteditable="true"]'))||
   node?.querySelector('[aria-label="Настроить фрагмент"]')||content.querySelector('.part-quick-add-button')||close;
  target.focus({preventScroll:true});
  if(node){
   const bounds=node.getBoundingClientRect(),viewport=content.getBoundingClientRect();
   if(bounds.top<viewport.top||bounds.bottom>viewport.bottom)node.scrollIntoView({block:'nearest'});
  }
 }

 function refresh(){
  const current=lookup();
  if(!current){if(modal.open)modal.close();return;}
  const {doc,block,item,index}=current,hint=item.hint,theme={...doc.theme,...block.style};
  const active=document.activeElement,activePart=active?.closest('.accordion-part');
  const oldIndex=activePart?[...content.querySelectorAll('.accordion-part')].indexOf(activePart):-1;
  const scroll=content.scrollTop;
  applyTheme(modal,theme);
  if(title!==active)title.value=hint.title;
  content.replaceChildren(renderAccordionParts(hint,index,{
   theme,editing:true,course:doc,dialogueTextColor:block.style?.text,partsPath:`buttons.${index}.hint`,scrollElement:content,
   onAccordionEdit:()=>{onChange(null);refresh();},
   onAuthorSelect:({partId})=>focusPart(partId),
   onPartSettings:id=>onSettings(id,()=>focusPart(id,{settings:true}),refresh)
  }));
  content.scrollTop=scroll;
    if(activePart){
   const replacement=partNode(activePart.dataset.partId)||content.querySelectorAll('.accordion-part')[oldIndex];
   const label=active.getAttribute('aria-label');
   const control=label&&[...replacement?.querySelectorAll('button')||[]].find(node=>node.getAttribute('aria-label')===label&&!node.disabled);
   if(control)control.focus({preventScroll:true});
   else focusPart(replacement?.dataset.partId);
  }
  for(const control of history.querySelectorAll('[data-history]')){
   const background=document.querySelector('#app [data-history="'+control.dataset.history+'"]');
   if(background)control.disabled=background.disabled;
  }
 }

 title.addEventListener('input',()=>{
  const current=lookup();
  if(!current)return;
  current.item.hint.title=title.value;onChange(current.item.id+':hint-title');
 });
 modal.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||!(event.ctrlKey||event.metaKey)||event.altKey)return;
  if(!['KeyZ','KeyY'].includes(event.code))return;
  event.preventDefault();applyHistory(event.code==='KeyY'||event.shiftKey?'redo':'undo');
 });
 modal.addEventListener('close',()=>{
  editor.destroy();modal.remove();onClose();
  if(!document.activeElement?.closest('#canvas')&&trigger.isConnected)trigger.focus({preventScroll:true});
 },{once:true});
 modal.append(el('div',{class:'hint-author-heading'},
  el('div',{},el('h2',{},'Редактор подсказки'),el('label',{class:'field'},el('span',{},'Название подсказки'),title)),close),
  controls,content);
 refresh();document.body.append(modal);modal.showModal();close.focus();
 return {element:modal,refresh};
}
