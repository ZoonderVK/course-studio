import {el,removeDialog} from './dom.js?v=nested-lists-55';
let active=null;
export const mobilePanelKind=()=>active?.kind||null;
export const mobilePanelScroll=()=>active?.dialog.querySelector('.mobile-panel-body')?.scrollTop||0;
export function closeMobilePanel({focus=true}={}){if(!active)return;const record=active;active=null;record.restoreFocus=focus;record.dialog.close();}
// Move the real panel, rather than cloning its inputs and losing listeners or draft edits.
export function openMobilePanel({kind,title,panel,trigger,onChoose}={}){
 if(!panel)return;closeMobilePanel({focus:false});
 const placeholder=document.createComment('mobile-panel:'+kind);panel.before(placeholder);
 const close=el('button',{type:'button',class:'icon-button','aria-label':'Закрыть панель'},'×'),body=el('div',{class:'mobile-panel-body'},panel),d=el('dialog',{class:'mobile-panel mobile-panel-'+kind,'aria-label':title},el('header',{class:'mobile-panel-header'},el('h2',{},title),close),body);
 const record={kind,dialog:d,restoreFocus:true};active=record;trigger?.setAttribute('aria-expanded','true');
 close.addEventListener('click',()=>d.close());
 if(onChoose)d.addEventListener('click',event=>{if(event.target.closest(onChoose))d.close();});
 d.addEventListener('click',event=>{if(event.target===d){const r=d.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)d.close();}});
 d.addEventListener('close',()=>{removeDialog(d,()=>{
  if(panel.parentNode!==body)return;
  if(placeholder.isConnected)placeholder.replaceWith(panel);else panel.remove();
 });trigger?.setAttribute('aria-expanded','false');if(active===record)active=null;document.documentElement.classList.toggle('mobile-panel-open',!!active);if(record.restoreFocus&&trigger?.isConnected)trigger.focus({preventScroll:true});});
 document.body.append(d);document.documentElement.classList.add('mobile-panel-open');d.showModal();close.focus({preventScroll:true});return d;
}
