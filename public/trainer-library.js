import {librarySortField,sortLibrary} from './library-layout.js';
import {el} from './dom.js';
import {catalogIcon} from './studio-icons.js';
import {trainerIcon} from './trainer-icon.js';
export const filterTrainers=(entries,query)=>{const needle=query.normalize('NFC').trim().toLocaleLowerCase('ru');return entries.filter(c=>c.title.normalize('NFC').toLocaleLowerCase('ru').includes(needle));};
function courseBadges(courses,onOpen){
 if(!courses?.length)return null;
 return el('div',{class:'trainer-course-badges','aria-label':'Курсы с этим тренажёром'},...courses.map(course=>{
  const characters=Array.from(course.title),label=characters.length>32?characters.slice(0,31).join('')+'…':course.title;
  return el('button',{type:'button',class:'course-tag-badge trainer-course-badge',title:course.title,
   'aria-label':'Открыть курс «'+course.title+'»',style:{'--linked-course-accent':course.accent},onclick:()=>onOpen(course.id)},label);
 }));
}
export function trainerLibraryBrowser({entries,query='',view='grid',sort='updated',button,icon,onOpen,onCreate,onArchive,onCopy,onState=()=>{},formatSize,formatDate,kind='dialogue'}){
 const sim=kind==='simulation';
 const root=el('section',{class:'course-library-browser trainer-library-browser'}),grid=el('div',{class:'course-grid'}),count=el('div',{class:'count-label','aria-live':'polite'}),search=el('input',{type:'search',placeholder:sim?'Найти симуляцию…':'Найти диалог…','aria-label':sim?'Найти симуляцию по названию':'Найти диалог по названию'}),switcher=el('div',{class:'library-view-switch',role:'group','aria-label':sim?'Отображение симуляций':'Отображение диалогов'});search.value=query;
 const modes=['grid','list'].map(mode=>{const b=button(mode==='grid'?'Плитки':'Список',()=>{view=mode;paint();},'',mode==='grid'?'grid':'list');switcher.append(b);return b;});
 function paint(){onState({query,view,sort});grid.classList.toggle('is-list',view==='list');modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(view===(i?'list':'grid'))));const matches=sortLibrary(filterTrainers(entries,query),sort);count.replaceChildren(sim?'Симуляции':'Диалоги',el('span',{},matches.length===entries.length?String(entries.length):`${matches.length} из ${entries.length}`));grid.replaceChildren();
  for(const c of matches){
   const menu=el('details',{class:'course-card-menu'},
    el('summary',{'aria-label':'Действия с '+(sim?'симуляцией':'диалогом')+' «'+c.title+'»'},'⋯'),
    el('div',{class:'course-card-actions'},
     button(c.canEdit?'Редактировать':'Посмотреть',()=>onOpen(c.id),'','edit'),
     c.canEdit&&onCopy?button('Сделать копию',async event=>{const control=event.currentTarget;control.disabled=true;try{await onCopy(c);}finally{control.disabled=false;}},'','copy'):null,
     c.canManage?button('Удалить',()=>onArchive(c),'danger','trash'):null));
   const art=el('div',{class:'card-art trainer-library-art','aria-hidden':'true'},sim?catalogIcon('software-simulation'):trainerIcon());
   const description=c.description?.trim()||(sim?'Практика работы в программе по скриншотам':'');
   const open=el('button',{class:'card-open',type:'button',onclick:()=>onOpen(c.id)},view==='grid'?art:null,
    el('div',{class:'card-body'},
     el('span',{class:'card-badge'},sim?'Симуляция ПО':'Диалоговый тренажёр'),
     el('h3',{},c.title),description?el('p',{},description):null,
     el('small',{class:'card-owner'},c.ownerName?'Автор: '+c.ownerName:'')));
   const main=el('div',{class:'trainer-card-main'},view==='list'?art:null,open,courseBadges(c.usedInCourses,onOpen));
   grid.append(el('article',{class:'course-card trainer-library-card'},menu,main,
    el('div',{class:'card-footer'},el('span',{class:'card-list-owner'},c.ownerName?'Автор: '+c.ownerName:''),
     el('span',{},formatSize(c.sizeBytes)),el('span',{},'Изменён '+formatDate(c.updatedAt)))));
  }
  if(!query.trim())grid.append(el('button',{class:'new-card',type:'button',onclick:onCreate},el('span',{},'+'),el('span',{},sim?'Начать новую симуляцию':'Начать новый диалог')));
  if(!matches.length&&query.trim())grid.append(el('div',{class:'empty'},el('strong',{},sim?'Симуляции не найдены':'Диалоги не найдены'),el('p',{},'Попробуйте другое название.'),button('Сбросить поиск',()=>{query='';search.value='';paint();},'ghost')));
 }
 search.addEventListener('input',()=>{query=search.value;paint();});root.append(el('div',{class:'library-tools'},count,el('div',{class:'library-display-controls'},librarySortField(sort,value=>{sort=value;paint();}),switcher)),el('div',{class:'library-find-row'},el('label',{class:'search-wrap'},icon('search'),search)),grid);paint();return root;
}
