import {el} from './dom.js?v=nested-lists-55';
export function chapterRail(course,{selectedId,canEdit,icon,onSelect,onMove}){
 const control=(name,label,action,disabled)=>el('button',{type:'button',class:'icon-button',title:label,'aria-label':label,...(disabled?{disabled:''}:{}),onclick:action},icon(name));
 return el('aside',{class:'chapter-rail'},el('div',{class:'rail-label'},'Главы курса'),...course.chapters.map((ch,i)=>el('div',{class:'rail-chapter-row','data-chapter-id':ch.id},el('button',{class:'rail-chapter'+(ch.id===selectedId?' active':''),onclick:()=>onSelect(ch)},`${String(i+1).padStart(2,'0')}  ${ch.title}`,el('small',{},ch.kind==='final-test'?[icon('exam'),'Итоговый тест']:`${ch.blocks.length} блоков`)),canEdit?el('div',{class:'rail-chapter-actions'},control('up','Поднять главу «'+ch.title+'»',()=>onMove(ch.id,-1),i===0),control('down','Опустить главу «'+ch.title+'»',()=>onMove(ch.id,1),i===course.chapters.length-1)):null)));
}
