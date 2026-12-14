import {el,removeDialog} from './dom.js?v=nested-lists-55';
import {studioSvg} from './studio-icons.js';
import {aiKitVersion} from './ai-kit-version.js';

const plugin='course-studio-codex-plugin.zip';
const skill='course-studio-course-skill.zip';
const chatGPT=[
 ['Откройте «Плагины»','Скачайте '+plugin+' и оставьте его в формате ZIP. В боковом меню ChatGPT выберите «Плагины».'],
 ['Нажмите «Добавить»','На странице плагинов найдите кнопку справа от поиска. Откроется меню способов установки.'],
 ['Выберите «Загрузить архив плагина»','Нужен второй пункт меню. Если его нет, проверьте, доступна ли загрузка плагинов в вашем рабочем пространстве ChatGPT.'],
 ['Укажите ZIP из загрузок','В окне «Новый плагин» нажмите на ссылку или перетащите в него '+plugin+'.'],
 ['Подтвердите установку','Проверьте имя архива и нажмите «Добавить плагин» внизу окна. Дождитесь окончания установки.'],
 ['Проверьте навык','Откройте настройки плагина Course Studio. Переключатель у course-studio-course должен быть включён, как в примере. Теперь откройте новый чат и приложите материалы и бриф.']
];

const claudeSteps=[
 ['Откройте «Плагины»','Скачайте '+skill+' и оставьте его в формате ZIP. В боковом меню Claude выберите «Плагины» под пунктом Code.'],
 ['Нажмите «Добавить»','На странице «Плагины» откройте меню справа от поиска и фильтров.'],
 ['Выберите «Загрузить плагин»','Нажмите первый пункт меню. Если он недоступен, проверьте разрешения на установку плагинов в вашем рабочем пространстве Claude.'],
 ['Выберите файл плагина','В разделе «Файл плагина» выберите или перетащите в пунктирную рамку '+skill+'.'],
 ['Проверьте предпросмотр','Убедитесь, что в предпросмотре появился Course Studio или навык course-studio-course. Внизу слева нажмите «Загрузить».'],
 ['Попробуйте в чате','Убедитесь, что появилась отметка «Добавлено». Нажмите «Попробовать в чате» и приложите бриф и материалы для курса или диалога.']
];

// Interactive excerpts of the Russian ChatGPT interface. Only the current action is active.
function example(index,advance,claude){
 const row=(...items)=>el('div',{class:'install-row'},...items);
 const icon=path=>studioSvg(path,'install-icon');
 const target=(label,...items)=>el('button',{type:'button',class:'install-target',onclick:advance,'aria-label':'Пример — '+label},...items);
 const title=text=>el('strong',{},text);
 const panel=(...items)=>el('div',{class:'install-panel'},...items);
 if(claude){
  const upload=icon('M12 16V3M7 8l5-5 5 5M4 20h16');
  switch(index){
   case 0:return panel(title('Claude'),row('＋　Создать'),row('Ваша библиотека'),row('〈〉 Code'),target('Плагины',icon('M8 5l4 4 3-3 3 3-3 3 4 4M6 8l10 10M5 10l-2 2 9 9 2-2M7 17l-5 5'),'Плагины'));
   case 1:return panel(title('Плагины'),row(el('span',{class:'install-search'},'Поиск'),target('Добавить','Добавить ⌄')),row('Все　Коннекторы　Skills'),row(title('Ваши плагины')));
   case 2:return panel(target('Загрузить плагин',upload,'Загрузить плагин'),row('Добавить пользовательский коннектор'),row('Создать плагин'),row('Создать с помощью Claude'),row('Добавить маркетплейс'));
   case 3:return panel(title('Загрузить плагин'),row('Файл плагина'),el('div',{class:'install-drop'},target('Выбрать файл',upload,'Перетащите сюда файлы плагинов или Skills либо выберите их')));
   case 4:return panel(title('Загрузить плагин'),row(skill),title('Предпросмотр'),row('course-studio-course'),row(target('Загрузить','Загрузить'),'Отмена'));
   case 5:return panel(title('Course Studio'),row('✓ Добавлено',target('Попробовать в чате','Попробовать в чате')),title('Skills'),row('course-studio-course'));
  }
 }
 switch(index){
  case 0:return panel(title('ChatGPT ⌄'),row(icon('M4 20h16V11M4 20V4h9M10 14l1-4 9-9 3 3-9 9Z'),'Новый чат'),
   row(icon('M3 5h7l2 3h9v12H3Z'),'Пространство'),
   target('Плагины',icon('M7 10a5 5 0 1 1 10 0v5a3 3 0 1 1-6 0v-3a4 4 0 1 0-4 4M12 22A10 10 0 1 1 22 12'),'Плагины'),row('•••　Ещё'));
  case 1:return panel(title('Плагины'),row(el('span',{class:'install-search'},'Искать плагины'),target('Добавить','Добавить ⌄')),row(title('Плагины'),'Навыки'),row('Популярное ›'));
  case 2:return panel(row('Создать плагин'),target('Загрузить архив плагина',icon('M14 3H5v18h7M14 3l5 5h-5V3M18 14v8M14 18h8'),'Загрузить архив плагина'),row('Добавить пользовательский сервер MCP'));
  case 3:return panel(title('Новый плагин'),el('div',{class:'install-drop'},icon('M12 16V3M7 8l5-5 5 5M4 14v6h16v-6'),'Перетащите плагин сюда или',target('Выбрать ZIP','нажмите, чтобы загрузить его')));
  case 4:return panel(title('Новый плагин'),el('div',{class:'install-drop'},title(plugin),'Выбрать файл'),row('Отмена',target('Добавить плагин','Добавить плагин')));
  case 5:return panel(row(el('b',{},'C'),title('Course Studio')),title('Навыки'),row('course-studio-course',target('Навык включён',el('span',{class:'install-switch'}))));
 }
}

export function showPluginInstall(service){
 let steps=service==='Claude'?claudeSteps:chatGPT;
 const dialog=el('dialog',{class:'dialog plugin-install','aria-label':'Как установить в ChatGPT или Claude'});
 const close=()=>dialog.close();
 const button=(label,onclick,style='')=>el('button',{type:'button',class:'button '+style,onclick},label);
 const body=el('div',{class:'dialog-content','aria-live':'polite','aria-atomic':'true'});
 const back=button('Назад',()=>render(index-1));
 const advance=()=>index===steps.length-1?close():render(index+1);
 const next=button('Далее',advance,'primary');
 const platforms=el('div',{class:'install-platforms',role:'group','aria-label':'Выберите сервис'});
 for(const [label,guide] of [['ChatGPT',chatGPT],['Claude',claudeSteps]]){
  const choice=button(label,()=>{
   if(steps===guide)return;
   steps=guide;
   for(const item of platforms.children)item.setAttribute('aria-pressed',String(item===choice));
   render(0);
  });
  choice.setAttribute('aria-pressed',String(guide===steps));
  platforms.append(choice);
 }
 let index=0;
 function render(step){
  if(step<0||step>=steps.length)return;
  index=step;
  const [heading,text]=steps[index];
  const file=steps===chatGPT?plugin:skill;
  const restore=body.contains(document.activeElement);
  const description=el('p',{},text);
  if(index===0){
   const [before,after]=text.split(file);
   description.replaceChildren(before,el('a',{class:'install-file',href:'/'+file+'?v='+aiKitVersion,download:file},file),after);
  }
  body.replaceChildren(el('span',{class:'install-progress'},'Шаг '+(index+1)+' из '+steps.length),
   el('h3',{},heading),description,
   el('div',{class:'install-demo'},example(index,advance,steps===claudeSteps)));
  body.scrollTop=0;
  next.textContent=index===steps.length-1?'Готово':'Далее';
  back.disabled=index===0;
  if(restore||back.disabled&&document.activeElement===back)next.focus({preventScroll:true});
 }
 dialog.append(el('div',{class:'dialog-header'},el('h2',{},'Инструкция по установке'),button('Закрыть',close,'ghost')),
  platforms,body,el('div',{class:'dialog-footer'},back,next));
 dialog.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
   event.preventDefault();
   render(index+(event.key==='ArrowLeft'?-1:1));
  }
 });
 dialog.addEventListener('close',()=>removeDialog(dialog),{once:true});
 document.body.append(dialog);
 render(0);
 dialog.showModal();
 next.focus({preventScroll:true});
}
