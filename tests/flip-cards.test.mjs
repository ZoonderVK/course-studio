import {newCourseButton,maxCourseButtons} from '../public/course-buttons-model.js';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {el} from '../public/dom.js?v=nested-lists-55';
import {partKinds,calloutPresets,calloutIcons} from '../public/core.js?v=nested-lists-55';
import assert from 'node:assert/strict';
import {newCourse,newBlock,newFlipCard,newAccordionPart,duplicateFlipCard,validateCourse,mediaUsage,remapCourseMedia,contentTarget} from '../public/core.js?v=nested-lists-55';
import {renderBlock,renderChapter} from '../public/renderer.js';
import {createStudySession} from '../public/study.js?v=nested-lists-55';
import {FLIP_STUDY_DELAY} from '../public/flip-cards.js';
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


test('flip-card contract supports both composite faces, independent copies, rich paths and media round trips',()=>{
 const c=newCourse(),b=newBlock('flip-cards');c.chapters[0].blocks=[b];b.required=true;
 const asset='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';c.assets=[{id:asset,name:'scheme.png',mime:'image/png'}];
 const image=newAccordionPart('image');image.src='asset:'+asset;b.content.cards[0].back.parts.push(image,newAccordionPart('list'));b.content.cards[0].front.rich={title:[{runs:[{text:'Вопрос',marks:{note:'Уточнение'}}]}]};
 for(const columns of [1,2,3,4]){b.content.columns=columns;assert.deepEqual(validateCourse(c),[]);}
 assert.equal(contentTarget(b.content,'cards.0.back.parts.1.caption').holder,image);assert.equal(contentTarget(b.content,'cards.0.front.title').holder,b.content.cards[0].front);assert.equal(contentTarget(b.content,'cards.0.front.__proto__.body'),null);
 assert.equal(duplicateFlipCard(b.content,0),true);assert.notEqual(b.content.cards[0].id,b.content.cards[1].id);assert.notEqual(b.content.cards[0].back.id,b.content.cards[1].back.id);assert.notEqual(b.content.cards[0].back.parts[1].id,b.content.cards[1].back.parts[1].id);assert.deepEqual(validateCourse(c),[]);assert.equal(mediaUsage(c,'asset:'+asset).length,2);
 const copy=JSON.parse(JSON.stringify(c));remapCourseMedia(copy,new Map([[asset,other]]));copy.assets[0].id=other;assert.deepEqual(validateCourse(copy),[]);assert.equal(mediaUsage(copy,'asset:'+other).length,2);
 for(const content of [null,{}, {...b.content,columns:5},{...b.content,height:100},{...b.content,cards:[]},{...b.content,cards:[null]},{...b.content,cards:[b.content.cards[0],b.content.cards[0]]},{...b.content,cards:[{...newFlipCard(),back:null}]}]){b.content=content;assert.doesNotThrow(()=>validateCourse(c));assert.ok(validateCourse(c).length);}
});
test('flip controls switch accessible faces, respect selection/scroll gestures and expose all four grid choices',t=>{
 fakeDOM(t);const c=newCourse(),b=newBlock('flip-cards');b.content.cards.push(newFlipCard(),newFlipCard());
 for(const columns of [1,2,3,4]){b.content.columns=columns;const node=renderBlock(b,c.theme);assert.equal(byClass(node,'flip-cards-grid')[0].style['--flip-columns'],String(columns));}
 const node=renderBlock(b,c.theme),card=byClass(node,'flip-card')[0],front=byClass(card,'flip-card-front')[0],back=byClass(card,'flip-card-back')[0],controls=byClass(card,'flip-card-toggle');
 assert.equal(front.inert,false);assert.equal(back.inert,true);assert.ok(controls[0].textContent.includes('нажми, чтобы перевернуть'));
 controls[0].listeners.click[0]({stopPropagation(){}});assert.ok(card.classList.contains('is-flipped'));assert.equal(front.inert,true);assert.equal(back.attributes['aria-hidden'],'false');controls[1].listeners.click[0]({stopPropagation(){}});assert.equal(card.classList.contains('is-flipped'),false);
 card.listeners.pointerdown[0]({clientX:10,clientY:20});card.listeners.pointermove[0]({clientX:10,clientY:100});card.listeners.click[0]({target:{closest:()=>null}});assert.equal(card.classList.contains('is-flipped'),false);
 card.listeners.pointerdown[0]({clientX:10,clientY:20});card.listeners.click[0]({target:{closest:()=>true}});assert.equal(card.classList.contains('is-flipped'),false);card.listeners.click[0]({target:{closest:()=>null}});assert.equal(card.classList.contains('is-flipped'),true);
});
test('required flip-cards wait for both faces, bottom scroll and delayed reveal; progress restores',async t=>{
 const body=fakeDOM(t);t.mock.timers.enable({apis:['setTimeout']});const c=newCourse(),b=newBlock('flip-cards');b.content.cards=[b.content.cards[0]];b.required=true;c.chapters[0].blocks=[b,newBlock('text')];c.chapters[0].blocks[1].content.body='Продолжение курса';
 const study=createStudySession(),page=renderChapter(c,c.chapters[0],{studySession:study});body.append(page);await Promise.resolve();const card=byClass(page,'flip-card')[0],faces=byClass(card,'flip-card-body'),controls=byClass(card,'flip-card-toggle');
 t.mock.timers.tick(FLIP_STUDY_DELAY);assert.equal(study.status(b).visited.size,1);assert.equal(page.textContent.includes('Продолжение курса'),false);
 faces[1].scrollHeight=900;faces[1].clientHeight=250;controls[0].listeners.click[0]({stopPropagation(){}});t.mock.timers.tick(FLIP_STUDY_DELAY);assert.equal(study.status(b).complete,false);
 faces[1].scrollTop=650;faces[1].listeners.scroll[0]();t.mock.timers.tick(FLIP_STUDY_DELAY-1);assert.equal(study.status(b).complete,false);t.mock.timers.tick(1);assert.equal(study.status(b).complete,true);assert.ok(card.classList.contains('is-studied'));assert.equal(page.textContent.includes('Продолжение курса'),false);t.mock.timers.tick(650);assert.equal(page.textContent.includes('Продолжение курса'),true);
 const restored=createStudySession();restored.restore(study.snapshot());assert.equal(restored.status(b).complete,true);assert.equal(renderChapter(c,c.chapters[0],{studySession:restored}).textContent.includes('Продолжение курса'),true);
});
test('author faces retain the edited side and provide rich paths, reorder handles and independent copying',t=>{
 const body=fakeDOM(t),c=newCourse(),b=newBlock('flip-cards');let changes=0;const options={editing:true,onAccordionEdit:()=>changes++};let node=renderBlock(b,c.theme,options);body.append(node);
 assert.equal(find(node,n=>n.attributes['data-rich-path']==='cards.0.back.title').length,0);const text=find(node,n=>n.attributes['data-rich-path']==='cards.0.back.parts.0.body')[0];assert.equal(text.attributes.contenteditable,'true');assert.ok(byClass(node,'accordion-part-drag').length);assert.equal(byClass(node,'flip-card-drag').length,2);
 byClass(node,'flip-card-toggle')[0].listeners.click[0]({stopPropagation(){}});node=renderBlock(b,c.theme,options);assert.equal(byClass(node,'flip-card')[0].classList.contains('is-flipped'),true);find(node,n=>n.attributes['aria-label']==='Копировать карточку с обеими сторонами')[0].click();assert.equal(changes,1);assert.equal(b.content.cards.length,3);assert.deepEqual(validateCourse({...c,chapters:[{...c.chapters[0],blocks:[b]}]}),[]);
});
test('imported title-only faces display on the canvas and in the player',t=>{
 fakeDOM(t);const course=newCourse(),block=newBlock('flip-cards'),card=block.content.cards[0];
 Object.assign(card.front,{title:'Bfl-s1 / Cfl-s1',body:'',parts:[]});
 Object.assign(card.back,{title:'',body:'',parts:[{...newAccordionPart('text'),body:'Европейская классификация'}]});
 delete block.content.heightMode;course.chapters[0].blocks=[block];
 const restored=JSON.parse(JSON.stringify(course));assert.deepEqual(validateCourse(restored),[]);
 for(const editing of [false,true]){
  const node=renderBlock(restored.chapters[0].blocks[0],restored.theme,{editing});
  assert.equal(byClass(node,'flip-card-front')[0].querySelector('h3').textContent,card.front.title);
  assert.match(byClass(node,'flip-card-back')[0].textContent,/Европейская классификация/);
 }
});

test('required faces cannot be credited while images load or the browser tab is hidden',async t=>{
 const body=fakeDOM(t);t.mock.timers.enable({apis:['setTimeout']});const c=newCourse(),b=newBlock('flip-cards');b.content.cards=[b.content.cards[0]];b.required=true;
 const study=createStudySession(),node=renderBlock(b,c.theme,{studySession:study});body.append(node);await Promise.resolve();t.mock.timers.tick(FLIP_STUDY_DELAY);
 const back=byClass(node,'flip-card-body')[1],loading=new N('div');loading.className='image-loader';back.append(loading);byClass(node,'flip-card-toggle')[0].listeners.click[0]({stopPropagation(){}});t.mock.timers.tick(FLIP_STUDY_DELAY);assert.equal(study.status(b).visited.size,1);
 loading.classList.add('is-loaded');document.visibilityState='hidden';back.listeners.scroll[0]();await Promise.resolve();t.mock.timers.tick(FLIP_STUDY_DELAY);assert.equal(study.status(b).complete,false);document.visibilityState='visible';back.listeners.scroll[0]();t.mock.timers.tick(FLIP_STUDY_DELAY);assert.equal(study.status(b).complete,true);
});

test('actual editor panel renders both side editors, nested media and saveable column/height controls',t=>{
 fakeDOM(t);document.querySelector=()=>null;const c=newCourse(),b=newBlock('flip-cards');
 b.content.cards[0].front.parts.push(newAccordionPart('image'),newAccordionPart('list'),newAccordionPart('callout'));
 const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),code=source.slice(source.indexOf('const newPanelItem='),source.indexOf('function paintCanvas('))+source.slice(source.indexOf('function inspectorDisclosure('),source.indexOf('function propertiesPanel('))+source.slice(source.indexOf('function flipCardsEditor('),source.indexOf('function coverDialog('));
 const field=(label,value,change)=>{const input=el('input');input.value=value;input.change=change;return el('label',{},el('span',{},label),input);};
 const button=(label,click)=>el('button',{onclick:click},label),noop=()=>{},names=['newCourseButton','maxCourseButtons','selectAuthorElement','state','dragGrip','el','field','selectField','button','ib','course','markChanged','updateCanvas','refreshAccordion','bindChapterDrag','styleFields','mediaFields','partKinds','newAccordionPart','newFlipCard','duplicateFlipCard','calloutPresets','calloutIcons','noteInsertion'];
 const values=[newCourseButton,maxCourseButtons,noop,{},()=>el('button'),el,field,(label,value,choices,change)=>field(label,value,change),button,(icon,label,click)=>button(label,click),()=>c,noop,noop,noop,noop,()=>el('div'),()=>el('div'),partKinds,newAccordionPart,newFlipCard,duplicateFlipCard,calloutPresets,calloutIcons,id=>insertions.push(id)];
 const insertions=[];
 const panel=new Function(...names,code+';return flipCardsEditor;')(...values)(b);
 const inputs=find(panel,n=>n.tagName==='INPUT'),paths=inputs.map(n=>n.dataset.contentKey).filter(Boolean);assert.ok(paths.includes('cards.0.front.parts.0.body'));assert.ok(paths.includes('cards.0.back.parts.0.body'));assert.ok(paths.includes('cards.0.back.title'));
 assert.equal(b.content.heightMode,'auto');assert.equal(inputs[2].parentNode.hidden,true);
 inputs[0].change('3');inputs[1].change('fixed');assert.equal(inputs[2].parentNode.hidden,false);
 inputs[2].change(420);assert.equal(b.content.columns,3);assert.equal(b.content.height,420);
 inputs[1].change('auto');assert.equal(inputs[2].parentNode.hidden,true);assert.equal(b.content.height,420);find(panel,n=>n.tagName==='BUTTON'&&n.textContent==='Добавить карточку')[0].click();assert.equal(b.content.cards.length,3);assert.deepEqual(insertions,[b.content.cards[2].id]);assert.deepEqual(validateCourse({...c,chapters:[{...c.chapters[0],blocks:[b]}]}),[]);
});
test('image renderer readiness starts mandatory face credit after the image actually loads',async t=>{
 const body=fakeDOM(t);t.mock.timers.enable({apis:['setTimeout']});const c=newCourse(),b=newBlock('flip-cards');b.content.cards=[b.content.cards[0]];b.required=true;const image=newAccordionPart('image');image.src='https://example.org/schema.png';b.content.cards[0].front.parts.push(image);
 const study=createStudySession(),node=renderBlock(b,c.theme,{studySession:study});body.append(node);await Promise.resolve();t.mock.timers.tick(FLIP_STUDY_DELAY);assert.equal(study.status(b).visited.size,0);
 find(node,n=>n.tagName==='IMG')[0].onload();await Promise.resolve();t.mock.timers.tick(FLIP_STUDY_DELAY);assert.equal(study.status(b).visited.size,1);
});

test('nested canvas insertion and copying work by identity and author controls stay out of playback',t=>{
 fakeDOM(t);const course=newCourse(),block=newBlock('accordion');block.content.items=[{id:crypto.randomUUID(),title:'Раздел',body:'',parts:[newAccordionPart('text'),newAccordionPart('image')]}];const item=block.content.items[0];let changes=0,selection;
 const options={editing:true,onAccordionEdit:()=>changes++,onAuthorSelect:value=>selection=value},node=renderBlock(block,course.theme,options);
 const menus=byClass(node,'nested-insertion-menu');assert.equal(menus.length,2);find(menus[1],n=>n.getAttribute('aria-label')==='Вставить: Акцент')[0].click();assert.equal(item.parts[1].kind,'callout');assert.equal(item.parts[2].kind,'image');assert.equal(selection.partId,item.parts[1].id);
 const copyNode=renderBlock(block,course.theme,options);find(copyNode,n=>n.getAttribute('aria-label')==='Копировать фрагмент')[1].click();assert.equal(item.parts[2].kind,'callout');assert.notEqual(item.parts[1].id,item.parts[2].id);assert.equal(changes,2);assert.equal(selection.partId,item.parts[2].id);assert.deepEqual(validateCourse({...course,chapters:[{...course.chapters[0],blocks:[block]}]}),[]);
 const playback=renderBlock(block,course.theme);assert.equal(byClass(playback,'nested-insertion-menu').length,0);assert.equal(byClass(playback,'accordion-part-tools').length,0);
});
