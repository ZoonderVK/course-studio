import {el,removeDialog} from './dom.js?v=nested-lists-55';
import {applyTheme,renderAccordionParts} from './renderer.js?v=nested-lists-55';
import {attachInlineEditor} from './inline-editor.js?v=nested-lists-55';
import {contentTarget,partKinds} from './core.js?v=nested-lists-55';

export function openHintAuthor({lookup,trigger,onChange,onImageFile,partFields,onClose,historyControls,applyHistory}){
 const initial=lookup();
 if(!initial)return null;

 const modal=el('dialog',{class:'course-button-hint hint-author-editor','aria-label':'Редактор подсказки','data-block-id':initial.block.id});
 const title=el('input',{class:'input',type:'text',maxlength:'500','aria-label':'Название подсказки'});
 const close=el('button',{class:'course-hint-close',type:'button','aria-label':'Закрыть подсказку',onclick:()=>modal.close()},'×');
 const content=el('div',{class:'hint-author-content'});
 const settingsHeading=el('h3',{},'Настройки фрагмента');
 const fields=el('div',{class:'hint-author-fields'});
 const settings=el('aside',{class:'hint-author-settings','aria-label':'Настройки фрагмента'},settingsHeading,fields);
 const layout=el('div',{class:'hint-author-layout'},content,settings);
 const editButton=el('button',{class:'button',type:'button',onclick:()=>showPane('content',true)},'Содержимое');
 const settingsButton=el('button',{class:'button',type:'button',onclick:()=>showPane('settings',true)},'Настройки');
 const controls=el('div',{class:'hint-author-toolbar'});
 let selectedId=null,renderedPart=null;
 const editor=attachInlineEditor(content,(_,path,rich,plain,{group}={})=>{
  const current=lookup();
  const target=current&&contentTarget(current.block.content,path);
  if(!target)return;
  target.holder[target.key]=plain;
  target.holder.rich||={};
  target.holder.rich[target.key]=rich;
  onChange(group?current.block.id+':'+path:null);
  const field=[...fields.querySelectorAll('[data-content-key]')].find(node=>node.dataset.contentKey===path);
  if(field)field.value=plain;
 },{variables:()=>lookup()?.doc.variables||[]});
 const history=historyControls();
 editor.toolbar.append(history);controls.append(editor.toolbar);

 function partNode(id){
  return [...content.querySelectorAll('.accordion-part[data-part-id]')].find(node=>node.dataset.partId===id);
 }

 function showPane(pane,focus=false){
  layout.dataset.pane=pane;
  editButton.setAttribute('aria-pressed',String(pane==='content'));
  settingsButton.setAttribute('aria-pressed',String(pane==='settings'));
  if(!focus)return;
  if(pane==='settings')(fields.querySelector('input,select,textarea,button,summary')||settingsButton).focus({preventScroll:true});
  else focusPart(selectedId);
 }

 function paintSettings(current,{force=false}={}){
  const {parts}=current.item.hint;
  const position=parts.findIndex(part=>part.id===selectedId);
  const part=parts[position];
  for(const node of content.querySelectorAll('.accordion-part[data-part-id]'))node.classList.toggle('nested-author-target',node.dataset.partId===selectedId);
  if(!force&&renderedPart===part)return;
  const changed=()=>{onChange(null);refresh();};
  renderedPart=part;
  settingsHeading.textContent=part?partKinds[part.kind]:'Настройки фрагмента';
  fields.replaceChildren(part?partFields(current,part,position,{changed,refresh:()=>{onChange(null);refresh(true);}}):
   el('p',{class:'inline-help'},'Добавьте фрагмент, чтобы открыть его настройки.'));
 }

 function selectPart(id){
  const current=lookup();
  if(!id||!current||selectedId===id)return;
  selectedId=id;settings.scrollTop=0;paintSettings(current);
 }

 function focusPart(id){
  const node=partNode(id);
  const target=node?.querySelector('.canvas-image-choose,[contenteditable="true"]')||
   node?.querySelector('[aria-label="Настроить фрагмент"]')||content.querySelector('.part-quick-add-button')||close;
  target.focus({preventScroll:true});
  if(node){
   const bounds=node.getBoundingClientRect(),viewport=content.getBoundingClientRect();
   if(bounds.top<viewport.top||bounds.bottom>viewport.bottom)node.scrollIntoView({block:'nearest'});
  }
 }

 function refresh(rebuildSettings=false){
  const current=lookup();
  if(!current){if(modal.open)modal.close();return;}
  const {doc,block,item,index}=current,hint=item.hint,theme={...doc.theme,...block.style};
  const active=document.activeElement,activePart=active?.closest('.accordion-part');
  const oldIndex=activePart?[...content.querySelectorAll('.accordion-part')].indexOf(activePart):-1;
  const scroll=content.scrollTop;
  if(!hint.parts.some(part=>part.id===selectedId))selectedId=(hint.parts[Math.max(0,oldIndex)]||hint.parts.at(-1))?.id||null;
  applyTheme(modal,theme);
  if(title!==active)title.value=hint.title;
  content.replaceChildren(renderAccordionParts(hint,index,{
   theme,editing:true,course:doc,dialogueTextColor:block.style?.text,partsPath:`buttons.${index}.hint`,scrollElement:content,
   onAccordionEdit:()=>{onChange(null);refresh(true);},
   onDialogueEdit:()=>{onChange(null);refresh(true);},
   onImageFile:(holder,key,file)=>onImageFile(doc,holder,key,file,()=>{
    onChange(null);
    if(!modal.open)return;
    if(hint.parts.includes(holder))selectedId=holder.id;
    refresh(true);
   }),
   onAuthorSelect:({partId})=>{selectPart(partId);focusPart(partId);},
   onPartSettings:id=>{selectPart(id);showPane('settings',true);}
  }));
  content.scrollTop=scroll;
  paintSettings(current,{force:rebuildSettings});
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

 for(const name of ['focusin','pointerdown'])content.addEventListener(name,event=>selectPart(event.target.closest('.accordion-part[data-part-id]')?.dataset.partId));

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
  editor.destroy();removeDialog(modal);onClose();
  if(!document.activeElement?.closest('#canvas')&&trigger.isConnected)trigger.focus({preventScroll:true});
 },{once:true});
 modal.append(el('div',{class:'hint-author-heading'},
  el('div',{},el('h2',{},'Редактор подсказки'),el('label',{class:'field'},el('span',{},'Название подсказки'),title)),close),
  controls,el('div',{class:'hint-author-pane-controls','aria-label':'Область редактора'},editButton,settingsButton),layout);
 showPane('content');
 refresh();document.body.append(modal);modal.showModal();close.focus();
 return {element:modal,refresh};
}
