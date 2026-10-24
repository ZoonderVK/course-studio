import test from 'node:test';
import assert from 'node:assert/strict';
import {validRichDoc,safeRichLink,applyRichMark,readRichDOM,selectedRichRuns,richPlainText} from '../public/rich-model.js';
import {richRun,openClarification} from '../public/rich-interactions.js';
import {newCourse,newBlock,newAccordionPart,validateCourse,contentTarget} from '../public/core.js';
class N {
 constructor(tag='',text=''){this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.attributes={};this.dataset={};this.listeners={};this._text=text;this.style={setProperty(k,v){this[k]=v;}};this.hidden=false;}
 get className(){return this.attributes.class||'';}set className(v){this.attributes.class=v;}
 get classList(){return {remove:(...names)=>{this.className=this.className.split(' ').filter(c=>!names.includes(c)).join(' ');},contains:c=>this.className.split(' ').includes(c),add:c=>{if(!this.className.split(' ').includes(c))this.className+=' '+c;},toggle:(c,on)=>{const set=new Set(this.className.split(' ').filter(Boolean));if(on??!set.has(c))set.add(c);else set.delete(c);this.className=[...set].join(' ');}};}
 setAttribute(k,v){this.attributes[k]=String(v);if(k==='hidden')this.hidden=true;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=String(v);}
 get firstChild(){return this.children[0];}
 removeAttribute(k){delete this.attributes[k];}
 contains(node){return node===this||this.children.some(child=>child.contains(node));}
 closest(selector){if(selector==='dialog'&&this.tagName==='DIALOG')return this;if(selector==='[data-rich-path]'&&this.hasAttribute('data-rich-path'))return this;return this.parentNode?.closest(selector)||null;}
 getBoundingClientRect(){return {left:20,top:30,right:220,bottom:60};}
 hasAttribute(k){return Object.hasOwn(this.attributes,k);}
 getAttribute(k){return this.attributes[k];}
 append(...children){for(const c of children){this.children.push(c);c.parentNode=this;}}prepend(...children){for(const c of children.reverse()){this.children.unshift(c);c.parentNode=this;}}
 replaceChildren(...children){this.children=[];this.append(...children);}addEventListener(type,fn){(this.listeners[type]||=[]).push(fn);}click(){for(const fn of this.listeners.click||[])fn({});}
 focus(){this.focused=true;}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}
 querySelectorAll(selector){return find(this,n=>n!==this&&(selector.startsWith('.')&&n.className.split(' ').includes(selector.slice(1))||selector.startsWith('[')&&n.hasAttribute(selector.slice(1,-1))));}querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 get isConnected(){return this===globalThis.document?.body||!!this.parentNode?.isConnected;}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}set textContent(v){this._text=String(v);this.children=[];}
}
const find=(root,check)=>[root,...root.children.flatMap(n=>find(n,()=>true))].filter(check);
function fakeDOM(t){const oldDocument=globalThis.document,oldNode=globalThis.Node;globalThis.Node=N;const body=new N('body');globalThis.document={body,createElement:tag=>new N(tag),createElementNS:(_,tag)=>new N(tag),createTextNode:text=>new N('',text)};t.after(()=>{globalThis.document=oldDocument;globalThis.Node=oldNode;});return body;}
const byClass=(root,name)=>find(root,n=>n.className.split(' ').includes(name));



test('formatting applies to exact selection boundaries across styled runs and paragraphs',()=>{
 const doc=[{runs:[{text:'Начало ',marks:{bold:true}},{text:'конец',marks:{italic:true}}]},{runs:[{text:'Следующий абзац',marks:{}}]}],plain=richPlainText(doc);
 const linked=applyRichMark(doc,3,18,'link','https://example.org/path');assert.equal(richPlainText(linked),plain);assert.equal(linked[0].runs[0].text,'Нач');assert.equal(linked[0].runs[0].marks.link,undefined);assert.equal(linked[0].runs[1].marks.link,'https://example.org/path');assert.equal(linked[0].runs[1].marks.bold,true);assert.equal(linked[0].runs.at(-1).marks.italic,true);assert.equal(validRichDoc(linked),true);
 const note=applyRichMark(linked,3,18,'note','Пояснение');assert.equal(selectedRichRuns(note,3,18).every(r=>r.marks.note==='Пояснение'&&!r.marks.link),true);
 const hidden=applyRichMark(note,3,18,'spoiler',true),groups=selectedRichRuns(hidden,3,18).map(r=>r.marks.spoiler);assert.equal(new Set(groups).size,1);assert.match(groups[0],/^[a-f0-9-]{36}$/);const clear=applyRichMark(hidden,3,18,'clear',null);assert.equal(selectedRichRuns(clear,3,18).every(r=>!Object.keys(r.marks).length),true);assert.equal(clear[0].runs[0].marks.bold,true);
});
test('unsafe links and malformed annotations are rejected while note text is plain data',()=>{
 for(const link of ['javascript:alert(1)','data:text/html,x','https://user:password@example.org','/relative','ftp://example.org']){assert.equal(safeRichLink(link),false);assert.equal(validRichDoc([{runs:[{text:'x',marks:{link}}]}]),false);}
 for(const marks of [{note:''},{note:' '.repeat(10)},{note:'x'.repeat(5001)},{spoiler:'anything'},{link:12}])assert.equal(validRichDoc([{runs:[{text:'x',marks}]}]),false);
 assert.equal(validRichDoc([{runs:[{text:'x',marks:{note:'<script>alert(1)</script>',spoiler:true,link:'https://example.org'}}]}]),true);
});
test('DOM serialization preserves link, note and spoiler metadata and records selection positions without adding paragraphs',()=>{
 const text=s=>({nodeType:3,nodeValue:s}),node=(tag,children,attrs={})=>({nodeType:1,tagName:tag,childNodes:children,style:{},getAttribute:k=>attrs[k]||null}),start=node('SPAN',[]),end=node('SPAN',[]),positions=new Map([[start,null],[end,null]]),root=node('DIV',[node('P',[text('Первая')]),start,node('P',[node('A',[text('Ссылка')],{href:'https://example.org'}),node('SPAN',[text('Тайна')],{'data-rich-spoiler':'true','data-rich-note':'Объяснение'}),end])]);
 const result=readRichDOM(root,{positions});assert.equal(richPlainText(result),'Первая\n\nСсылкаТайна');assert.equal(positions.get(start),8);assert.equal(positions.get(end),19);assert.equal(result[1].runs[0].marks.link,'https://example.org');assert.equal(result[1].runs[1].marks.note,'Объяснение');assert.equal(result[1].runs[1].marks.spoiler,true);
});
test('new formats validate in chapter metadata, image captions and nested lists and image captions',()=>{
 const c=newCourse(),doc=[{runs:[{text:'Справка',marks:{note:'Объяснение',spoiler:true}}]}];c.chapters[0].rich={title:doc,description:doc};const image=newBlock('image');image.content.rich={caption:doc};const a=newBlock('tabs'),part=newAccordionPart('image');part.rich={caption:doc};a.content.items[0].parts.push(part,{...newAccordionPart('list'),rich:{body:doc}});c.chapters[0].blocks=[image,a];assert.deepEqual(validateCourse(c),[]);assert.equal(contentTarget(image.content,'caption').holder,image.content);assert.equal(contentTarget(a.content,'items.0.parts.1.caption').holder,part);
});
test('learner links open externally and a multi-run spoiler reveals together; author text stays editable',t=>{
 const body=fakeDOM(t),group='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',field=new N('div');field.setAttribute('data-rich-path','body');const a=richRun({text:'Первая часть',marks:{spoiler:group}}),b=richRun({text:'Вторая часть',marks:{spoiler:group,bold:true}});field.append(a,b);body.append(field);assert.equal(a.firstChild.inert,true);a.listeners.click[0]({preventDefault(){},stopPropagation(){}});assert.equal(a.classList.contains('is-revealed'),true);assert.equal(b.classList.contains('is-revealed'),true);assert.equal(b.firstChild.inert,false);
 const link=richRun({text:'Сайт',marks:{link:'https://example.org'}});assert.equal(link.tagName,'A');assert.equal(link.getAttribute('target'),'_blank');assert.equal(link.getAttribute('rel'),'noopener noreferrer');const author=richRun({text:'Скрытый',marks:{spoiler:true}},{editing:true});assert.equal(author.classList.contains('is-author'),true);assert.equal(author.listeners.click,undefined);
});
test('clarification popup displays literal text within viewport and closes by button',t=>{
 const body=fakeDOM(t),oldWindow=globalThis.window;globalThis.window={innerWidth:320,innerHeight:600,addEventListener(){},removeEventListener(){}};document.addEventListener=()=>{};document.removeEventListener=()=>{};t.after(()=>globalThis.window=oldWindow);const anchor=new N('span');body.append(anchor);const popup=openClarification(anchor,'<img src=x onerror=alert(1)>');assert.equal(popup.style.width,'296px');assert.equal(byClass(popup,'rich-note-popup-text')[0].textContent,'<img src=x onerror=alert(1)>');assert.equal(find(popup,n=>n.tagName==='IMG').length,0);find(popup,n=>n.attributes['aria-label']==='Закрыть уточнение')[0].click();assert.equal(popup.isConnected,false);
});

test('whole-field selection measures paragraph boundaries without keeping marker nodes',async t=>{
 const {readRichSelection}=await import('../public/rich-model.js'),old=globalThis.document,root={nodeType:1,tagName:'DIV',style:{},childNodes:[],contains:()=>true,getAttribute:()=>null},text=s=>({nodeType:3,nodeValue:s}),p=s=>({nodeType:1,tagName:'P',style:{},getAttribute:()=>null,childNodes:[text(s)]});root.childNodes=[p('Первая'),p('Вторая')];
 globalThis.document={createElement:()=>({nodeType:1,tagName:'SPAN',style:{},childNodes:[],getAttribute:()=>null,remove(){root.childNodes=root.childNodes.filter(n=>n!==this);}})};t.after(()=>globalThis.document=old);
 const range={collapsed:false,startContainer:root,endContainer:root,cloneRange(){return {collapse(start){this.start=start;},insertNode(node){if(this.start)root.childNodes.unshift(node);else root.childNodes.push(node);}};}};
 const selected=readRichSelection(root,range);assert.equal(selected.from,0);assert.equal(selected.to,'Первая\n\nВторая'.length);assert.equal(root.childNodes.length,2);assert.equal(richPlainText(selected.doc),'Первая\n\nВторая');
});

for(const editing of [false,true])test(`clarification trigger opens on hover and click in ${editing?'editor':'learner'} mode, above preview dialog`,t=>{
 const body=fakeDOM(t),oldWindow=globalThis.window;let selected=false;
 globalThis.window={innerWidth:320,innerHeight:600,getSelection:()=>({isCollapsed:!selected}),addEventListener(){},removeEventListener(){}};
 document.addEventListener=()=>{};document.removeEventListener=()=>{};t.after(()=>globalThis.window=oldWindow);
 const preview=new N('dialog'),trigger=richRun({text:'Термин',marks:{note:'Пояснение термина'}},{editing});body.append(preview);preview.append(trigger);
 const close=popup=>find(popup,n=>n.attributes['aria-label']==='Закрыть уточнение')[0].click();
 trigger.listeners.pointerenter[0]({pointerType:'mouse'});let popup=byClass(preview,'rich-note-popup')[0];assert.ok(popup);assert.equal(popup.parentNode,preview);assert.equal(popup.querySelector('.rich-note-popup-text').textContent,'Пояснение термина');close(popup);
 if(editing){selected=true;trigger.listeners.click[0]({stopPropagation(){}});assert.equal(byClass(preview,'rich-note-popup').length,0);selected=false;}
 trigger.listeners.click[0]({preventDefault(){},stopPropagation(){}});popup=byClass(preview,'rich-note-popup')[0];assert.ok(popup);close(popup);
 if(!editing){trigger.listeners.keydown[0]({key:'Enter',preventDefault(){},stopPropagation(){}});popup=byClass(preview,'rich-note-popup')[0];assert.ok(popup);close(popup);}
});
