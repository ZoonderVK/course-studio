import {el} from './dom.js?v=nested-lists-55';
import {safeExternal} from './core.js?v=nested-lists-55';
import {buttonActions,buttonHoverEffects,maxCourseButtons,newCourseButton,copyButtonAppearance,courseButtonColors} from './course-buttons-model.js';

export function courseButtonsEditor(block,{course,field,selectField,mediaFields,button,disclosure,changed,refresh,editHint,selectItem}){
 const {buttons}=block.content;
 const root=el('div',{class:'course-buttons-editor'});
 for(const [index,item]of buttons.entries()){
  const card=disclosure('button:'+item.id,item.label,index===0);
  card.classList.add('item-editor');card.dataset.itemId=item.id;
  const set=(key,value,repaint=false)=>{item[key]=value;(repaint?refresh:changed)();};
  const move=offset=>{[buttons[index],buttons[index+offset]]=[buttons[index+offset],item];refresh();};
  const actions=el('div',{class:'actions'},
   el('button',{type:'button',class:'button ghost','aria-label':'Поднять кнопку',disabled:index===0?'':undefined,onclick:()=>move(-1)},'↑'),
   el('button',{type:'button',class:'button ghost','aria-label':'Опустить кнопку',disabled:index===buttons.length-1?'':undefined,onclick:()=>move(1)},'↓'),
   el('button',{type:'button',class:'button ghost',disabled:buttons.length===1?'':undefined,onclick:()=>{buttons.splice(index,1);refresh();}},'Удалить'));
  card.append(actions,field('Надпись',item.label,value=>{
   item.label=value.trim()?value:'Кнопка';
   card.querySelector('summary').textContent=item.label;
   changed();
  },{maxLength:200}),selectField('Действие',item.action,Object.entries(buttonActions),value=>{
   if(item.label===buttonActions[item.action])item.label=buttonActions[value];
   set('action',value,true);
  }));
  if(item.action==='chapter')card.append(selectField('Глава',item.chapterId,[['','Выберите главу'],...course.chapters.map(chapter=>[chapter.id,chapter.title])],value=>set('chapterId',value)));
  if(item.action==='link'){
   const link=field('HTTPS-ссылка',item.url,value=>{
    const input=link.querySelector('input');
    const valid=safeExternal(value.trim(),true)&&value.length<=2000;
    input.setCustomValidity(valid?'':'Укажите HTTPS-ссылку.');
    set('url',valid?value.trim():'');
   },{type:'url',maxLength:2000,placeholder:'https://…'});
   card.append(link);
  }
  if(item.action==='hint')card.append(field('Название подсказки',item.hint.title,value=>{item.hint.title=value;changed();},{maxLength:500}),editHint(item,index));
  const style=el('details',{class:'part-style-settings','data-ui-key':'button-style:'+item.id},el('summary',{},'Оформление кнопки'));
  const a=item.appearance,colors=courseButtonColors(a,{...course.theme,...block.style}),setStyle=(key,value)=>{a[key]=value;changed();};
  for(const [key,label]of [
   ['background','Заливка'],['text','Текст'],
   ['hoverBackground','Заливка при наведении'],['hoverText','Текст при наведении']
  ])style.append(field(label,colors[key],value=>setStyle(key,value),{type:'color'}));
  style.append(el('div',{},field('Скругление, px',a.radius??block.style.radius??course.theme.radius,value=>setStyle('radius',value),{type:'number',min:0,max:80}),
   selectField('Тень',a.shadow,[['theme','По теме'],['none','Нет'],['soft','Мягкая'],['bold','Выраженная']],value=>setStyle('shadow',value)),
   selectField('Эффект при наведении',a.hoverEffect,Object.entries(buttonHoverEffects),value=>setStyle('hoverEffect',value)),
   mediaFields('Изображение кнопки',item,refresh,'image'),
   item.image?button('Убрать изображение',()=>set('image','',true),'ghost'):null,
   mediaFields('Изображение при наведении',item,refresh,'hoverImage'),
   item.hoverImage?button('Убрать изображение при наведении',()=>set('hoverImage','',true),'ghost'):null,
   button('Сбросить оформление',()=>{Object.assign(item,{appearance:newCourseButton().appearance,image:'',hoverImage:''});refresh();},'ghost'),
   buttons.length>1?button('Применить оформление ко всем кнопкам',()=>{copyButtonAppearance(item,buttons);refresh();}):null));
  card.append(style);root.append(card);
 }
 if(buttons.length<maxCourseButtons)root.append(button('Добавить кнопку',()=>{
  const item=newCourseButton();buttons.push(item);refresh();selectItem(item.id);
 },'','plus'));
 return root;
}
