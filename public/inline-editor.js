import {removeDialog} from './dom.js?v=nested-lists-55';
import {variablePicker} from './course-variables-library.js';
import {variableToken} from './course-variables-model.js';
import {richParagraphNodes,supportsRichLists} from './rich-text.js';
import {attachRichTooltips,shortcutLabel,shortcutAction} from './rich-toolbar.js?v=nested-lists-55';
import {el,textElement} from './renderer.js?v=nested-lists-55';
import {readRichDOM,richPlainText,readRichSelection,applyRichMark,safeRichLink,selectedRichRuns,alignRichParagraphs,nonbreakingRichSpaces,colorHex,formatRichParagraphs,moveRichParagraphs,toggleRichList} from './rich-model.js?v=nested-lists-55';
export function attachInlineEditor(canvas,onChange,{variables}={}){
 let active=null,range=null,commandActive=false,editingDialog=null;const alignmentButtons=new Map(),colorInputs=new Map(),listButtons=new Map();let paragraphSelect,sizeSelect;
 const toolbar=el('div',{class:'rich-toolbar',role:'toolbar','aria-label':'Форматирование текста'}),label=el('span',{class:'rich-toolbar-label'},'Выделите текст в блоке');toolbar.append(label);
 const remember=()=>{const selection=document.getSelection();if(!selection?.rangeCount)return;const r=selection.getRangeAt(0),node=r.commonAncestorContainer.nodeType===1?r.commonAncestorContainer:r.commonAncestorContainer.parentElement,field=node?.closest?.('[contenteditable="true"][data-rich-path]');if(field&&canvas.contains(field)&&field.contains(selection.anchorNode)&&field.contains(selection.focusNode)){active=field;range=r.cloneRange();label.textContent='Форматирование';const anchor=selection.anchorNode===field?(field.children[Math.min(selection.anchorOffset,field.children.length-1)]||field):selection.anchorNode.nodeType===1?selection.anchorNode:selection.anchorNode.parentElement,paragraph=anchor?.closest?.('[data-rich-type],p,h1,h2,h3,li,[data-rich-path]'),value=paragraph?getComputedStyle(paragraph).textAlign:'left';for(const [align,button]of alignmentButtons)button.setAttribute('aria-pressed',String(align===(value==='start'?'left':value)));for(const [kind,button]of listButtons){button.disabled=!supportsRichLists(field.tagName);button.setAttribute('aria-pressed',String(paragraph?.closest('.rich-list')?.localName===kind));}if(paragraphSelect)paragraphSelect.value=paragraph?.getAttribute('data-rich-type')||(/^H[123]$/.test(paragraph?.tagName)?paragraph.tagName.toLowerCase():'p');if(sizeSelect){const size=paragraph?.style.fontSize;sizeSelect.value=size?parseInt(size,10):'';}const computed=anchor?getComputedStyle(anchor):null;for(const [cmd,input]of colorInputs){const color=colorHex(cmd==='foreColor'?computed?.color:computed?.backgroundColor);input.value=color||(cmd==='foreColor'?'#7560d3':'#fff0a8');}}};
 function changed(group=true){if(!active?.isConnected)return;const doc=readRichDOM(active);onChange(active.closest('[data-block-id]')?.dataset.blockId||null,active.dataset.richPath,doc,richPlainText(doc),{group});remember();}
 function command(cmd,value){remember();if(cmd==='removeFormat'){clearRich();return;}if(!active?.isConnected||!range)return;active.focus({preventScroll:true});const s=document.getSelection();s.removeAllRanges();s.addRange(range);commandActive=true;try{document.execCommand('styleWithCSS',false,true);document.execCommand(cmd,false,value);}finally{commandActive=false;}changed(false);}
 function transformText(transform,{wholeIfCollapsed=false}={}){remember();
  if(!active?.isConnected||!range){label.textContent='Выберите текст в блоке';return;}
  try{const field=active,selection=readRichSelection(field,range,{allowCollapsed:true}),from=wholeIfCollapsed&&range.collapsed?0:selection.from,to=wholeIfCollapsed&&range.collapsed?richPlainText(selection.doc).length:selection.to,result=transform(selection.doc,from,to),doc=Array.isArray(result)?result:result.doc;
   const replacement=textElement(field.tagName.toLowerCase(),richPlainText(doc),doc,field.dataset.richPath,true);field.style.textAlign=replacement.style.textAlign;field.replaceChildren(...replacement.childNodes);onChange(field.closest('[data-block-id]')?.dataset.blockId||null,field.dataset.richPath,doc,richPlainText(doc),{group:false});
   field.focus({preventScroll:true});const locate=offset=>{let index=0;for(;index<doc.length-1;index++){const length=doc[index].runs.reduce((n,r)=>n+r.text.length,0);if(offset<=length)break;offset=Math.max(0,offset-length-2);}const inline=['H1','H2','H3','SPAN','FIGCAPTION'].includes(field.tagName),target=inline&&doc.length===1&&!doc[0].type&&!doc[0].list?field:richParagraphNodes(field)[index]||field,walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);let n,last=null;while((n=walker.nextNode())){last=n;if(offset<=n.length)return [n,offset];offset-=n.length;}return last?[last,last.length]:[target,0];};
   const start=locate(Array.isArray(result)?selection.from:result.from),end=locate(Array.isArray(result)?selection.to:result.to),next=document.createRange();next.setStart(...start);next.setEnd(...end);const browserSelection=document.getSelection();browserSelection.removeAllRanges();browserSelection.addRange(next);range=next.cloneRange();remember();
  }catch(error){label.textContent=error.message;}
 }
 const alignment=value=>transformText((doc,from,to)=>alignRichParagraphs(doc,from,to,value));
 function customMark(key,title){remember();
  if(!active?.isConnected||!range||range.collapsed){label.textContent='Сначала выделите текст';return;}
  const field=active;let selection;try{selection=readRichSelection(field,range);}catch(error){label.textContent=error.message;return;}
  const chosen=selectedRichRuns(selection.doc,selection.from,selection.to),existing=chosen.length&&chosen.every(r=>r.marks[key]===chosen[0].marks[key])?chosen[0].marks[key]:null;
  function apply(value){
   if(!field.isConnected)return;const doc=applyRichMark(selection.doc,selection.from,selection.to,key,value),replacement=textElement(field.tagName.toLowerCase(),richPlainText(doc),doc,field.dataset.richPath,true);
   field.style.textAlign=replacement.style.textAlign;field.replaceChildren(...replacement.childNodes);active=field;onChange(field.closest('[data-block-id]')?.dataset.blockId||null,field.dataset.richPath,doc,richPlainText(doc),{group:false});
   field.focus({preventScroll:true});const next=document.createRange();next.selectNodeContents(field);next.collapse(false);const browserSelection=document.getSelection();browserSelection.removeAllRanges();browserSelection.addRange(next);range=next.cloneRange();
  }
  const dialog=el('dialog',{class:'rich-edit-dialog','aria-label':title}),form=el('form',{}),input=el(key==='note'?'textarea':'input',{class:'input',...(key==='note'?{rows:'6',maxlength:'5000'}:{type:'url',maxlength:'4096',placeholder:'https://example.com'}),'aria-label':key==='note'?'Текст уточнения':'Адрес ссылки'}),error=el('p',{class:'rich-edit-error',role:'alert'});
  input.value=typeof existing==='string'?existing:'';
  const close=()=>dialog.close();form.append(el('h3',{},title),el('p',{},key==='note'?'Уточнение появится при наведении или нажатии на выделенный текст.':'Ссылка откроется в новой вкладке.'),input,error,el('div',{class:'rich-edit-actions'},el('button',{type:'button',class:'button ghost',onclick:()=>{apply(null);close();}},'Убрать'),el('button',{type:'button',class:'button',onclick:close},'Отмена'),el('button',{type:'submit',class:'button primary'},'Применить')));
  form.addEventListener('submit',event=>{event.preventDefault();const value=input.value.trim();if(key==='link'&&!safeRichLink(value)){error.textContent='Введите полный адрес http:// или https://';return;}if(key==='note'&&!value){error.textContent='Добавьте текст уточнения';return;}try{apply(value);close();}catch(failure){error.textContent=failure.message;}});
  dialog.append(form);dialog.addEventListener('close',()=>{if(editingDialog===dialog)editingDialog=null;removeDialog(dialog);});document.body.append(dialog);editingDialog=dialog;dialog.showModal();input.focus();
 }
 function clearRich(){remember();
  if(!active?.isConnected||!range||range.collapsed)return;const selected=readRichSelection(active,range),doc=applyRichMark(selected.doc,selected.from,selected.to,'clear',null),replacement=textElement(active.tagName.toLowerCase(),richPlainText(doc),doc,active.dataset.richPath,true);active.style.textAlign=replacement.style.textAlign;active.replaceChildren(...replacement.childNodes);onChange(active.closest('[data-block-id]')?.dataset.blockId||null,active.dataset.richPath,doc,richPlainText(doc),{group:false});range=null;
 }
 function spoiler(){remember();
  if(!active?.isConnected||!range||range.collapsed){label.textContent='Сначала выделите текст';return;}
  try{const selected=readRichSelection(active,range),doc=applyRichMark(selected.doc,selected.from,selected.to,'spoiler',selectedRichRuns(selected.doc,selected.from,selected.to).every(r=>r.marks.spoiler)?null:true),replacement=textElement(active.tagName.toLowerCase(),richPlainText(doc),doc,active.dataset.richPath,true);active.style.textAlign=replacement.style.textAlign;active.replaceChildren(...replacement.childNodes);onChange(active.closest('[data-block-id]')?.dataset.blockId||null,active.dataset.richPath,doc,richPlainText(doc),{group:false});range=null;}catch(error){label.textContent=error.message;}
 }
 const paragraphOptions=[['p','Текст'],['h1','Заголовок H1'],['h2','Заголовок H2'],['h3','Заголовок H3']];
 paragraphSelect=el('select',{class:'rich-paragraph-select','aria-label':'Тип абзаца',onchange:()=>{const value=paragraphSelect.value;transformText((doc,from,to)=>formatRichParagraphs(doc,from,to,{type:value,fontSize:null}));}},...paragraphOptions.map(([value,label])=>el('option',{value},label)));
 sizeSelect=el('select',{class:'rich-size-select','aria-label':'Размер абзаца',onchange:()=>{const value=sizeSelect.value;transformText((doc,from,to)=>formatRichParagraphs(doc,from,to,{fontSize:value?Number(value):null}));}},el('option',{value:''},'По теме'),...Array.from({length:85},(_,i)=>el('option',{value:i+12},(i+12)+' px')));
 toolbar.append(paragraphSelect,sizeSelect);
 for(const [kind,title,markers] of [
  ['ol','Нумерованный список','M3 2h1v4M2 6h3 M2 9h3v2H2v2h3 M2 16h3v4H2 M2 18h3'],
  ['ul','Маркированный список','M3 4h1 M3 11h1 M3 18h1']
 ]){
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [key,value]of Object.entries({viewBox:'0 0 22 22',width:'18',height:'18',fill:'none',stroke:'currentColor','stroke-width':'1.4','stroke-linecap':'round','aria-hidden':'true'}))icon.setAttribute(key,value);
  const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d',markers+' M8 4h12 M8 11h12 M8 18h12');icon.append(path);
  const control=el('button',{type:'button',class:'rich-command rich-align',disabled:'','aria-label':title,'aria-pressed':'false','data-tooltip':title,onpointerdown:event=>event.preventDefault(),onclick:()=>{
   if(active?.isConnected&&supportsRichLists(active.tagName))transformText((doc,from,to)=>toggleRichList(doc,from,to,kind));
  }},icon);
  listButtons.set(kind,control);toolbar.append(control);
 }
 for(const [direction,label,symbol]of [[-1,'Переместить абзац вверх','↑¶'],[1,'Переместить абзац вниз','↓¶']])toolbar.append(el('button',{type:'button',class:'rich-command','aria-label':label,'data-tooltip':label,onpointerdown:e=>e.preventDefault(),onclick:()=>transformText((doc,from,to)=>moveRichParagraphs(doc,from,to,direction))},symbol));
 for(const [value,title]of [['left','По левому краю'],['center','По центру'],['right','По правому краю'],['justify','По ширине']]){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');for(const [k,v]of Object.entries({viewBox:'0 0 20 20',width:'18',height:'18',fill:'none',stroke:'currentColor','stroke-width':'1.5','aria-hidden':'true'}))svg.setAttribute(k,v);
  const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',Array.from({length:4},(_,i)=>{const width=i%2===0||value==='justify'?14:9,x=value==='center'?(20-width)/2:value==='right'?17-width:3;return `M${x} ${4+i*4}h${width}`;}).join(' '));svg.append(path);
  const key=shortcutLabel(value),control=el('button',{type:'button',class:'rich-command rich-align',title:title+' ('+key+')','data-tooltip':title,'data-shortcut':key,'aria-label':title,'aria-pressed':String(value==='left'),onpointerdown:e=>e.preventDefault(),onclick:()=>alignment(value)},svg);alignmentButtons.set(value,control);toolbar.append(control);
 }
 toolbar.append(el('button',{type:'button',class:'rich-command rich-nbsp',title:'Расставить неразрывные пробелы','data-tooltip':'Расставить неразрывные пробелы','aria-label':'Расставить неразрывные пробелы',onpointerdown:e=>e.preventDefault(),onclick:()=>transformText(nonbreakingRichSpaces,{wholeIfCollapsed:true})},'НБП'));
 if(variables)toolbar.append(el('button',{
  type:'button',class:'rich-command rich-variable-command','aria-label':'Вставить переменную','data-tooltip':'Вставить переменную',
  'aria-haspopup':'dialog',onpointerdown:event=>event.preventDefault(),onclick:()=>{
   remember();
   if(!active?.isConnected||!range){label.textContent='Поставьте курсор в текст блока';return;}
   const field=active,bookmark=range.cloneRange();
   const picker=variablePicker(variables(),name=>{
    if(!field.isConnected)return;
    active=field;range=bookmark;command('insertText',variableToken(name));
   });
   editingDialog=picker;
   picker.addEventListener('close',()=>{if(editingDialog===picker)editingDialog=null;},{once:true});
  }
 },'{{x}}'));
 for(const [key,text,title]of [['link','↗','Ссылка'],['note','i','Уточнение']])toolbar.append(el('button',{type:'button',class:'rich-command',title:title+(shortcutLabel(key)?' ('+shortcutLabel(key)+')':''),'data-tooltip':title,'data-shortcut':shortcutLabel(key),'aria-label':title,onpointerdown:event=>event.preventDefault(),onclick:()=>customMark(key,title)},text));
 toolbar.append(el('button',{type:'button',class:'rich-command',title:'Скрытый текст','aria-label':'Скрытый текст',onpointerdown:event=>event.preventDefault(),onclick:spoiler},'▧'));
 for(const [cmd,text,title]of [['bold','B','Жирный'],['italic','I','Курсив'],['underline','U','Подчёркнутый'],['strikeThrough','S','Зачёркнутый'],['subscript','x₂','Подстрочный'],['superscript','x²','Надстрочный'],['removeFormat','Tx','Очистить форматирование']])toolbar.append(el('button',{type:'button',class:'rich-command rich-'+cmd,title:title+(shortcutLabel(cmd)?' ('+shortcutLabel(cmd)+')':''),'data-tooltip':title,'data-shortcut':shortcutLabel(cmd),'aria-label':title,onpointerdown:e=>e.preventDefault(),onclick:()=>command(cmd)},text));
 for(const [cmd,title,value]of [['foreColor','Цвет текста','#7560d3'],['hiliteColor','Цвет выделения','#fff0a8']]){const input=el('input',{type:'color',value,'aria-label':title,oninput:e=>command(cmd,e.target.value)});colorInputs.set(cmd,input);toolbar.append(el('label',{class:'rich-color',title},el('span',{},cmd==='foreColor'?'A':'▰'),input));}
 toolbar.append(el('span',{class:'rich-hint'},'Ctrl+B / I / U'));
 const removeTooltips=attachRichTooltips(toolbar);
 const keydown=e=>{if(e.isComposing)return;const action=shortcutAction(e);if(!action||!e.target.closest?.('[contenteditable=\"true\"][data-rich-path]'))return;remember();e.preventDefault();if(alignmentButtons.has(action))alignment(action);else if(action==='link')customMark('link','Ссылка');else command(action);};
 const input=e=>{if(commandActive)return;const field=e.target.closest('[contenteditable="true"][data-rich-path]');if(!field)return;active=field;changed();};
 const paste=e=>{if(e.defaultPrevented)return;const field=e.target.closest('[contenteditable="true"][data-rich-path]');if(!field)return;e.preventDefault();active=field;document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));changed();};
 const drop=e=>{if(e.target.closest('[contenteditable="true"][data-rich-path]'))e.preventDefault();};
 const focus=e=>{if(e.target.matches?.('[contenteditable="true"][data-rich-path]')){active=e.target;remember();}};
 canvas.addEventListener('keydown',keydown);canvas.addEventListener('input',input);canvas.addEventListener('paste',paste);canvas.addEventListener('drop',drop);canvas.addEventListener('focusin',focus);document.addEventListener('selectionchange',remember);
 return {toolbar,destroy(){removeTooltips();editingDialog?.close();canvas.removeEventListener('keydown',keydown);canvas.removeEventListener('input',input);canvas.removeEventListener('paste',paste);canvas.removeEventListener('drop',drop);canvas.removeEventListener('focusin',focus);document.removeEventListener('selectionchange',remember);}};
}
