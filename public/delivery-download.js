import {el,removeDialog} from './dom.js?v=nested-lists-55';

function size(bytes){
 return (bytes/1048576).toLocaleString('ru-RU',{maximumFractionDigits:2})+' МБ';
}

export async function deliveryDownloadDialog(request,compression='none'){
 const status=el('p',{},'Подготавливаем пакет курса…');
 const progress=el('progress',{'aria-label':'Обработка файлов'});
 const body=el('div',{class:'dialog-content',role:'status','aria-busy':'true'},status,progress);
 const dialog=el('dialog',{class:'dialog','aria-label':'Экспорт курса'});
 const close=el('button',{type:'button',class:'button ghost',onclick:()=>dialog.close()},compression==='none'?'Закрыть':'Отменить');
 dialog.append(el('div',{class:'dialog-header'},el('h2',{},'Экспорт курса'),close),body);
 let jobId;
 function cancel(){
  if(jobId)void request({jobId,cancel:true}).catch(()=>{});
  jobId=null;
 }
 dialog.addEventListener('close',()=>{cancel();removeDialog(dialog);});
 document.body.append(dialog);
 dialog.showModal();
 try{
  let ticket=await request({compression});
  jobId=ticket.jobId;
  if(!dialog.open){cancel();return dialog;}
  while(!ticket.path){
   if(!jobId)throw Error('Не удалось получить ссылку на пакет.');
   status.textContent=ticket.done<ticket.total?'Обрабатываем файлы · '+ticket.done+' из '+ticket.total:'Собираем ZIP…';
   progress.max=ticket.total||1;
   progress.value=ticket.done;
   await new Promise(resolve=>setTimeout(resolve,750));
   if(!dialog.open)return dialog;
   ticket=await request({jobId});
   if(!dialog.open)return dialog;
  }
  jobId=null;
  const url=new URL(ticket.path,location.origin).href;
  const ready=ticket.size!==undefined;
  body.replaceChildren(el('p',{},ready?'Пакет готов · '+size(ticket.size):'Ссылка на пакет готова'));
  if(ready){
   body.append(el('p',{},'Файлы в пакете · '+size(ticket.before)+' → '+size(ticket.before-ticket.saved)));
   if(ticket.failed)body.append(el('p',{class:'notice'},'Не удалось сжать файлов: '+ticket.failed+'. В ZIP включены оригиналы.'));
  }
  body.append(el('a',{class:'button primary',href:url,target:'_blank',rel:'noopener noreferrer',download:ticket.filename},'↓ Скачать ZIP'),
   el('p',{class:'inline-help'},'Ссылка действует 10 минут. '+(ready?'':'Сборка архива начнётся при скачивании. ')+'Если измените курс, создайте новую ссылку.'),
   el('input',{class:'input',value:url,readonly:'','aria-label':'Ссылка на ZIP курса'}));
 }catch(error){
  cancel();
  body.replaceChildren(el('p',{class:'dialog-error',role:'alert'},error.message));
 }finally{
  close.textContent='Закрыть';
  body.setAttribute('aria-busy','false');
 }
 return dialog;
}
