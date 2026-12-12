import {el,removeDialog} from './dom.js?v=nested-lists-55';
import {builtinVariables,variableGroups,variableTypes,variableToken,variableKey,formatVariable,variableLocale} from './course-variables-model.js';
import {courseVariableReferenceIndex} from './course-variables-author.js';

export function variablePicker(variables,onPick){
 const dialog=el('dialog',{class:'rich-edit-dialog variable-picker','aria-label':'Вставить переменную'});
 const query=el('input',{class:'input',type:'search',placeholder:'Имя или описание','aria-label':'Найти переменную'});
 const choices=el('div',{class:'variable-picker-options'});
 const all=[...variables.map(item=>({...item,label:item.name,source:'custom'})),...builtinVariables];
 function paint(){
  const search=variableKey(query.value);
  const sections=Object.entries(variableGroups).flatMap(([source,title])=>{
   const rows=all.filter(item=>item.source===source&&(variableKey(item.name).includes(search)||variableKey(item.label).includes(search)));
   return rows.length?[el('section',{},el('h3',{},title),...rows.map(item=>el('button',{
    type:'button',class:'variable-choice',onclick:()=>{dialog.close();onPick(item.name);}
   },el('span',{},item.label),el('code',{},variableToken(item.name)))) )]:[];
  });
  choices.replaceChildren(...sections);
  if(!sections.length)choices.append(el('p',{class:'inline-help'},'Переменные не найдены.'));
 }
 query.addEventListener('input',paint);paint();
 dialog.append(el('div',{class:'variable-picker-heading'},el('h2',{},'Вставить переменную'),
  el('button',{type:'button',class:'button ghost',onclick:()=>dialog.close()},'Закрыть')),query,choices);
 dialog.addEventListener('close',()=>removeDialog(dialog),{once:true});
 document.body.append(dialog);dialog.showModal();query.focus();
 return dialog;
}

export function variableLibrary(course,{tabs,editable,button,onEdit,onDelete}){
 const main=el('main',{class:'main studio-pilot media-library-page variable-library'},
  el('div',{class:'heading-row'},el('div',{},el('h1',{class:'page-title'},'Библиотека'),
   el('p',{class:'subtitle'},'Вставляйте переменные в текст через {{x}} или пишите {{Имя}} вручную.')),
   editable?button('Создать переменную',()=>onEdit(),'primary','plus'):null),tabs);
 const custom=course.variables||[],locale=variableLocale(course),references=custom.length?courseVariableReferenceIndex(course):new Map();
 const body=el('div',{class:'variable-library-body'});
 for(const [key,title]of Object.entries(variableGroups)){
  const section=el('section',{class:'settings-card variable-section'},el('h2',{},title));
  if(key==='custom'){
   if(!custom.length)section.append(el('p',{class:'inline-help'},'Создайте переменную для значения, которое повторяется в курсе.'));
   for(const item of custom){
    const uses=references.get(variableKey(item.name))||[],count=uses.reduce((sum,use)=>sum+use.matches.length,0);
    const location=count?el('details',{class:'asset-usage'},el('summary',{},'Вставок: '+count),
     el('ul',{},...uses.map(({entry})=>el('li',{},[entry.location,entry.blockIndex?'Блок '+entry.blockIndex:'',entry.label].filter(Boolean).join(' · '))))):null;
    section.append(el('div',{class:'variable-row'},el('div',{class:'variable-summary'},
     el('code',{},variableToken(item.name)),el('span',{class:'variable-type'},variableTypes[item.type]),
     el('div',{class:'variable-value'},formatVariable(item,locale)),location),
     editable?el('div',{class:'actions'},button('Изменить',()=>onEdit(item),'ghost','edit'),
      button('Удалить',()=>onDelete(item,uses),'ghost','trash')):null));
   }
  }else{
   if(key==='lms')section.append(el('p',{class:'inline-help'},'При запуске вне LMS и при отсутствии данных подставляется пустое значение.'));
   if(key==='device')section.append(el('p',{class:'inline-help'},'Дата и время берутся с устройства обучающегося.'));
   for(const item of builtinVariables.filter(item=>item.source===key))section.append(el('div',{class:'variable-row'},
    el('div',{class:'variable-summary'},el('span',{},item.label),el('code',{},variableToken(item.name)))));
  }
  body.append(section);
 }
 main.append(body);return main;
}
