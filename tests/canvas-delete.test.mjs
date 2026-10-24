import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newCourse,newBlock,newAccordionPart,removeContentUnit,validateCourse} from '../public/core.js?v=nested-lists-55';
import {renderBlock} from '../public/renderer.js';
import {createHistory,removeBlock} from '../public/history.js';
class N {
 constructor(tag='',text=''){this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.attributes={};this.dataset={};this.listeners={};this._text=text;this.style={setProperty(k,v){this[k]=v;}};this.hidden=false;this.scrollHeight=100;this.clientHeight=100;this.scrollTop=0;}
 get className(){return this.attributes.class||'';}set className(v){this.attributes.class=v;}
 get classList(){return {remove:(...names)=>{this.className=this.className.split(' ').filter(c=>!names.includes(c)).join(' ');},contains:c=>this.className.split(' ').includes(c),add:c=>{if(!this.className.split(' ').includes(c))this.className+=' '+c;},toggle:(c,on)=>{const set=new Set(this.className.split(' ').filter(Boolean));if(on??!set.has(c))set.add(c);else set.delete(c);this.className=[...set].join(' ');}};}
 setAttribute(k,v){this.attributes[k]=String(v);if(k==='hidden')this.hidden=true;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=String(v);}
 hasAttribute(k){return Object.hasOwn(this.attributes,k);}
 getAttribute(k){return this.attributes[k];}
 append(...children){for(const c of children){this.children.push(c);c.parentNode=this;}}prepend(...children){for(const c of children.reverse()){this.children.unshift(c);c.parentNode=this;}}
 replaceChildren(...children){this.children=[];this.append(...children);}addEventListener(type,fn){(this.listeners[type]||=[]).push(fn);}click(){for(const fn of this.listeners.click||[])fn({});}
 focus(){this.focused=true;}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}
 querySelectorAll(selector){return find(this,n=>n!==this&&(selector.startsWith('.')&&n.className.split(' ').includes(selector.slice(1))||selector.split(',').some(tag=>n.tagName===tag.toUpperCase())));}querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 get isConnected(){return this===globalThis.document?.body||!!this.parentNode?.isConnected;}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}set textContent(v){this._text=String(v);this.children=[];}
}
const find=(root,check)=>[root,...root.children.flatMap(n=>find(n,()=>true))].filter(check);
function fakeDOM(t){const oldDocument=globalThis.document,oldNode=globalThis.Node;globalThis.Node=N;const body=new N('body');globalThis.document={body,createElement:tag=>new N(tag),createElementNS:(_,tag)=>new N(tag),createTextNode:text=>new N('',text)};t.after(()=>{globalThis.document=oldDocument;globalThis.Node=oldNode;});return body;}
const byClass=(root,name)=>find(root,n=>n.className.split(' ').includes(name));


test('every composite canvas unit has a red delete action and learner output has none',t=>{
 fakeDOM(t);const c=newCourse();
 for(const [type,label,key]of [['list','Удалить пункт списка','items'],['accordion','Удалить пункт аккордеона','items'],['tabs','Удалить вкладку','items'],['flip-cards','Удалить флип-карту','cards'],['carousel','Удалить текущий слайд','items'],['text-three','Удалить колонку','columns'],['images-three','Удалить изображение из ряда','items']]){
  const b=newBlock(type);if(type==='carousel')b.content.items.push(structuredClone(b.content.items[0]));let changes=0;
  const before=b.content[key].length,node=renderBlock(b,c.theme,{editing:true,onAccordionEdit:()=>changes++});
  const del=find(node,n=>n.attributes['aria-label']===label)[0];assert.ok(del,type);assert.ok(del.className.includes('canvas-delete'));let stopped=0;
  del.listeners.click[0]({preventDefault(){},stopPropagation(){stopped++;}});assert.equal(stopped,1);assert.equal(changes,1,type);assert.equal(type==='carousel'?b.content.items.length:type==='text-three'?b.content.columns.length:type==='images-three'?b.content.items.length:b.content[key].length,before-1,type);
  assert.equal(byClass(renderBlock(b,c.theme),'canvas-delete').length,0,type);
 }
});
test('nested fragment deletion works inside accordion, tabs and both flip faces without deleting siblings',t=>{
 fakeDOM(t);const c=newCourse();
 for(const type of ['accordion','tabs','flip-cards']){
  const b=newBlock(type),item=type==='flip-cards'?b.content.cards[0].front:b.content.items[0];item.body='';item.parts=[newAccordionPart('text'),newAccordionPart('list')];const keep=item.parts[1];let changed=0;
  const node=renderBlock(b,c.theme,{editing:true,onAccordionEdit:()=>changed++});const del=find(node,n=>n.attributes['aria-label']==='Удалить фрагмент')[0];del.click();assert.deepEqual(item.parts,[keep]);assert.equal(changed,1);assert.deepEqual(validateCourse({...c,chapters:[{...c.chapters[0],blocks:[b]}]}),[]);
 }
});
test('last canvas unit removes its enclosing block without leaving an invalid empty array',t=>{
 fakeDOM(t);const c=newCourse();
 for(const [type,label,key]of [['list','Удалить пункт списка','items'],['tabs','Удалить вкладку','items'],['accordion','Удалить пункт аккордеона','items'],['flip-cards','Удалить флип-карту','cards'],['carousel','Удалить текущий слайд','items']]){
  const b=newBlock(type);b.content[key]=[b.content[key][0]];let removed=0;const node=renderBlock(b,c.theme,{editing:true,onRemoveBlock:()=>removed++});find(node,n=>n.attributes['aria-label']===label)[0].click();assert.equal(removed,1,type);assert.equal(b.content[key].length,1);
 }
});
test('column and photo-row deletion converts types while preserving rich content, media and styles',()=>{
 const c=newCourse(),b=newBlock('text-three');b.style={radius:22};b.content.columns[2].body='Останется';const rich=[{runs:[{text:'Останется',marks:{bold:true}}]}];b.content.columns[2].rich={body:rich};c.chapters[0].blocks=[b];
 assert.equal(removeContentUnit(b,'columns',0),'removed');assert.equal(b.type,'text-two');assert.equal(removeContentUnit(b,'columns',0),'removed');assert.equal(b.type,'text');assert.equal(b.content.body,'Останется');assert.deepEqual(b.content.rich.body,rich);assert.deepEqual(b.style,{radius:22});assert.deepEqual(validateCourse(c),[]);
 const photo=newBlock('images-three');photo.content.items[2].src='https://example.org/photo.png';photo.content.items[2].caption='Подпись';photo.content.items[2].rich={caption:rich};c.chapters[0].blocks=[photo];removeContentUnit(photo,'items',0);assert.equal(photo.type,'images-two');removeContentUnit(photo,'items',0);assert.equal(photo.type,'image');assert.equal(photo.content.src,'https://example.org/photo.png');assert.deepEqual(photo.content.rich.caption,rich);assert.deepEqual(validateCourse(c),[]);
 for(const [kind,index]of [['__proto__',0],['items',-1],['items',3],['items',.5]]){const before=JSON.stringify(photo);assert.equal(removeContentUnit(photo,kind,index),'none');assert.equal(JSON.stringify(photo),before);}
});
test('flip faces ignore legacy titles in author and learner modes and start directly with material',t=>{
 fakeDOM(t);const c=newCourse(),b=newBlock('flip-cards');assert.equal(b.content.cards[0].front.title,'');assert.equal(b.content.cards[0].back.title,'');
 b.content.cards[0].front.title='Лицевая сторона';b.content.cards[0].back.title='Обратная сторона';
 for(const editing of [false,true]){const node=renderBlock(b,c.theme,{editing});assert.equal(node.textContent.includes('Лицевая сторона'),false);assert.equal(node.textContent.includes('Обратная сторона'),false);assert.ok(node.textContent.includes('Добавьте текст'));assert.equal(find(node,n=>/^cards\.\d+\.(front|back)\.title$/.test(n.attributes['data-rich-path']||'')).length,0);}
});
test('canvas block deletion records a complete undo step and leaves sibling blocks untouched',()=>{
 const c=newCourse(),b=newBlock('flip-cards'),sibling=newBlock('list');b.content.cards[0].back.parts.push(newAccordionPart('list'));c.chapters[0].blocks=[b,sibling];const before=structuredClone(c),history=createHistory();history.reset(c);const state={blockId:b.id};let paints=0;
 const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),code=source.slice(source.indexOf('function deleteCanvasBlock('),source.indexOf('function refreshAccordion('));
 const remove=new Function('editable','removeBlock','chapter','state','markChanged','paintCanvas','document','propertiesPanel','toast',code+';return deleteCanvasBlock;')(()=>true,removeBlock,()=>c.chapters[0],state,()=>history.commit(c),()=>paints++,{querySelector:()=>null},()=>null,()=>{});
 remove(b.id);assert.equal(state.blockId,null);assert.deepEqual(c.chapters[0].blocks,[sibling]);assert.equal(paints,1);assert.deepEqual(history.undo(),before);assert.equal(history.redo().chapters[0].blocks.length,1);
});
