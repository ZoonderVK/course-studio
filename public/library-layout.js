import {el} from './dom.js';
export function libraryHeading(title,description,actions=[]){return el('div',{class:'heading-row library-heading'},el('div',{class:'library-heading-copy'},el('h1',{class:'page-title'},title),el('p',{class:'subtitle'},description)),el('div',{class:'actions library-heading-actions'},...actions));}

const sortOptions=[['updated','По дате обновления'],['created','По дате создания'],['az','А–Я'],['za','Я–А']];
const titleOrder=new Intl.Collator('ru',{numeric:true,sensitivity:'base'});
export function sortLibrary(entries,sort){
 const title=(a,b)=>titleOrder.compare(a.title,b.title);
 return [...entries].sort((a,b)=>{
  if(sort==='az')return title(a,b);
  if(sort==='za')return title(b,a);
  const aDate=sort==='created'?a.createdAt||a.updatedAt:a.updatedAt;
  const bDate=sort==='created'?b.createdAt||b.updatedAt:b.updatedAt;
  return String(bDate||'').localeCompare(String(aDate||''))||title(a,b);
 });
}
export function librarySortField(sort,onChange){
 const select=el('select',{class:'input','aria-label':'Сортировка',onchange:()=>onChange(select.value)},
  ...sortOptions.map(([value,label])=>el('option',{value},label)));
 select.value=sortOptions.some(([value])=>value===sort)?sort:'updated';
 return select;
}
export function readLibrarySort(storage,key){
 try{return storage.getItem('studio-library-sort:'+key)||'updated';}catch{return 'updated';}
}
export function writeLibrarySort(storage,key,value){
 try{storage.setItem('studio-library-sort:'+key,value);}catch{}
}
