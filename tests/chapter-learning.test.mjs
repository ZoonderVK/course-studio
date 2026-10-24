import test from 'node:test';
import assert from 'node:assert/strict';
import {addCourseChapter,newCourse,newBlock,newAccordionPart,coverLayouts,validateCourse,remapCourseMedia,contentTarget,registerBlock} from '../public/core.js?v=nested-lists-55';
import {createStudySession} from '../public/study.js';
import {renderChapter,renderBlock} from '../public/renderer.js';
const asset='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',newAsset='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

test('cover and composite accordion content validate in either course mode and remap every image reference',()=>{
 for(const mode of ['single','chapters'])for(const layout of Object.keys(coverLayouts)){
  const c=newCourse('Обложка',mode);if(mode==='single')addCourseChapter(c);c.assets=[{id:asset,name:'cover.png',mime:'image/png'}];c.cover={src:'asset:'+asset,alt:'Обложка',layout};
  const b=newBlock('accordion');b.required=true;b.content.items[0].parts=['text','image','list','image','text'].map(newAccordionPart);
  for(const p of b.content.items[0].parts)if(p.kind==='image')p.src='asset:'+asset;
  b.content.customArrow='asset:'+asset;c.chapters[0].blocks=[b];assert.deepEqual(validateCourse(c),[]);
  const copy=JSON.parse(JSON.stringify(c));remapCourseMedia(copy,new Map([[asset,newAsset]]));copy.assets[0].id=newAsset;assert.deepEqual(validateCourse(copy),[]);assert.equal(copy.cover.src,'asset:'+newAsset);assert.equal(copy.chapters[0].blocks[0].content.items[0].parts[1].src,'asset:'+newAsset);assert.equal(copy.chapters[0].blocks[0].content.customArrow,'asset:'+newAsset);
 }
});
test('malformed covers, nested images, parts and mandatory settings return diagnostics without throwing',()=>{
 const c=newCourse(),b=newBlock('accordion');c.chapters[0].blocks=[b];for(const cover of [null,{src:'javascript:bad',alt:'',layout:'left'},{src:'',alt:'',layout:'constructor'}]){c.cover=cover;assert.ok(validateCourse(c).length);}delete c.cover;
 for(const parts of [null,[null],[{kind:'image',src:'asset:'+asset,alt:'',caption:'',layout:'full',body:''}],[{kind:'list',body:'one',ordered:'yes'}],[{kind:'code',body:'bad'}]]){b.content.items[0].parts=parts;assert.ok(validateCourse(c).length);}delete b.content.items[0].parts;
 b.required='yes';assert.ok(validateCourse(c).length);c.chapters[0].blocks=[{...newBlock('text'),required:true}];assert.ok(validateCourse(c).length);
 assert.equal(contentTarget(b.content,'items.0.title').holder,b.content.items[0]);assert.equal(contentTarget(b.content,'__proto__.body'),null);assert.equal(contentTarget(b.content,'items.10.body'),null);
});
test('standard completion contract deduplicates visits, survives navigation, resets on edits and excludes assessments',()=>{
 const study=createStudySession(),b=newBlock('accordion');b.required=true;assert.equal(study.status(b).complete,false);assert.equal(study.visit(b,0).complete,false);assert.equal(study.visit(b,0).visited.size,1);assert.equal(study.visit(b,999).visited.size,1);assert.equal(study.visit(b,1).complete,true);assert.equal(study.status(b).complete,true);
 b.content.items[0].body+=' changed';assert.equal(study.status(b).complete,false);
 registerBlock({type:'test-interactive',label:'Future interaction',group:'Интерактив',interactive:true,studyUnits:c=>c.count,defaults:()=>({count:3}),fields:[],validate:()=>true,render:'text'});const future=newBlock('test-interactive');future.required=true;assert.equal(study.isRequired(future),true);assert.equal(study.visit(future,2).complete,false);study.visit(future,0);assert.equal(study.visit(future,1).complete,true);
 registerBlock({type:'test-assessment',label:'Test',group:'Тесты',interactive:true,assessment:true,studyUnits:()=>1,defaults:()=>({}),fields:[],validate:()=>true,render:'text'});assert.equal(study.isRequired({...newBlock('test-assessment'),required:true}),false);
});

// Minimal DOM exercises actual learner renderers and timer-driven gates without a browser.
class N {
 constructor(tag='',text=''){this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.attributes={};this.dataset={};this.listeners={};this._text=text;this.style={setProperty(k,v){this[k]=v;}};this.hidden=false;}
 get className(){return this.attributes.class||'';}set className(v){this.attributes.class=v;}
 get classList(){return {remove:(...names)=>{this.className=this.className.split(' ').filter(c=>!names.includes(c)).join(' ');},contains:c=>this.className.split(' ').includes(c),add:c=>{if(!this.className.split(' ').includes(c))this.className+=' '+c;},toggle:(c,on)=>{const set=new Set(this.className.split(' ').filter(Boolean));if(on??!set.has(c))set.add(c);else set.delete(c);this.className=[...set].join(' ');}};}
 setAttribute(k,v){this.attributes[k]=String(v);if(k==='hidden')this.hidden=true;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=String(v);}
 getAttribute(k){return this.attributes[k];}
 getBoundingClientRect(){return this.rect||{top:0,bottom:100,height:100};}
 removeEventListener(type,fn){this.listeners[type]=(this.listeners[type]||[]).filter(x=>x!==fn);}
 append(...children){for(const c of children){this.children.push(c);c.parentNode=this;}}prepend(...children){for(const c of children.reverse()){this.children.unshift(c);c.parentNode=this;}}
 replaceChildren(...children){this.children=[];this.append(...children);}addEventListener(type,fn){(this.listeners[type]||=[]).push(fn);}click(){for(const fn of this.listeners.click||[])fn({});}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}
 querySelectorAll(selector){return find(this,n=>n!==this&&selector.startsWith('.')&&n.className.split(' ').includes(selector.slice(1)));}querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 get isConnected(){return this===globalThis.document?.body||!!this.parentNode?.isConnected;}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}set textContent(v){this._text=String(v);this.children=[];}
}
const find=(root,check)=>[root,...root.children.flatMap(n=>find(n,()=>true))].filter(check);
function fakeDOM(t){const oldDocument=globalThis.document,oldNode=globalThis.Node;globalThis.Node=N;const body=new N('body');globalThis.document={body,createElement:tag=>new N(tag),createElementNS:(_,tag)=>new N(tag),createTextNode:text=>new N('',text)};t.after(()=>{globalThis.document=oldDocument;globalThis.Node=oldNode;});return body;}
const byClass=(root,name)=>find(root,n=>n.className.split(' ').includes(name));
test('learner gates lazily hide later content and navigation until each required interaction is viewed with delays',t=>{
 const body=fakeDOM(t);t.mock.timers.enable({apis:['setTimeout']});
 const c=newCourse(),first=newBlock('accordion'),second=newBlock('accordion'),text=newBlock('text');first.required=true;second.required=true;text.content.body='Скрытое продолжение';c.chapters[0].blocks=[first,text,second];c.chapters.push({id:crypto.randomUUID(),title:'Следующая глава',description:'',blocks:[]});
 const study=createStudySession(),page=renderChapter(c,c.chapters[0],{studySession:study,onNavigate(){}});body.append(page);
 assert.equal(page.textContent.includes('Скрытое продолжение'),false);assert.equal(byClass(page,'chapter-next').length,0);
 let toggles=byClass(page,'accordion-toggle');toggles[0].click();t.mock.timers.tick(349);assert.equal(study.status(first).visited.size,0);toggles[0].click();t.mock.timers.tick(1000);assert.equal(study.status(first).visited.size,0);
 toggles[0].click();t.mock.timers.tick(350);toggles[1].click();t.mock.timers.tick(350);assert.equal(study.status(first).complete,true);assert.equal(page.textContent.includes('Скрытое продолжение'),false);t.mock.timers.tick(649);assert.equal(page.textContent.includes('Скрытое продолжение'),false);t.mock.timers.tick(1);assert.equal(page.textContent.includes('Скрытое продолжение'),true);assert.equal(byClass(page,'chapter-next').length,0);
 toggles=byClass(page,'accordion-toggle').slice(2);toggles.forEach(n=>n.click());t.mock.timers.tick(350);t.mock.timers.tick(650);assert.equal(byClass(page,'chapter-next').length,1);assert.equal(byClass(page,'study-lock').length,0);
 const reopened=renderChapter(c,c.chapters[0],{studySession:study,onNavigate(){}});assert.equal(byClass(reopened,'chapter-next').length,1);
});
test('nonrequired accordions remain unrestricted; cover appears only before first chapter; editing never gates content',t=>{
 fakeDOM(t);const c=newCourse('Вступление','single'),b=newBlock('accordion');addCourseChapter(c);b.content.items[0].parts=[{kind:'list',body:'Один\nДва',ordered:true},{...newAccordionPart('image'),layout:'right',body:'Текст рядом'}];c.chapters[0].blocks=[b,newBlock('text')];
 let page=renderChapter(c,c.chapters[0]);assert.equal(byClass(page,'course-block').length,2);assert.equal(byClass(page,'study-lock').length,0);assert.equal(byClass(page,'accordion-list')[0].tagName,'OL');assert.equal(byClass(page,'media-right').length,1);
 c.cover={src:'https://example.org/cover.png',alt:'Обложка',layout:'right'};page=renderChapter(c,c.chapters[0]);assert.equal(page.children[0].classList.contains('course-cover'),true);assert.equal(page.children[0].textContent.includes('Вступление'),true);
 c.chapters.push({id:crypto.randomUUID(),title:'Далее',description:'',blocks:[]});page=renderChapter(c,c.chapters[1]);assert.equal(byClass(page,'course-cover').length,0);
 b.required=true;const author=renderBlock(b,c.theme,{editing:true});assert.equal(byClass(author,'study-lock').length,0);assert.equal(byClass(author,'is-open').length,2);
});

test('canvas exposes nested drag handles and copy controls, and renders independent part styles and callout paths',async t=>{
 const {ensureAccordionIds}=await import('../public/core.js?v=nested-lists-55');fakeDOM(t);const c=newCourse(),b=newBlock('accordion');ensureAccordionIds(b.content);const callout=newAccordionPart('callout');callout.style={surface:'#ffeebb',radius:18,shadow:'bold',borderWidth:2};b.content.items[0].parts.push(callout);let changes=0;
 const author=renderBlock(b,c.theme,{editing:true,onAccordionEdit:()=>changes++});const parts=byClass(author,'accordion-part');assert.equal(parts.length,3);const styled=byClass(author,'nested-callout')[0];assert.equal(styled.style['--surface'],'#ffeebb');assert.equal(styled.style['--radius'],'18px');assert.match(styled.style['--block-shadow'],/0 14px/);assert.equal(styled.dataset.surface,'true');assert.equal(byClass(author,'accordion-item-drag').length,2);assert.equal(byClass(author,'accordion-part-drag').length,3);
 assert.ok(find(styled,n=>n.attributes['data-rich-path']==='items.0.parts.1.heading').length);const copy=find(author,n=>n.attributes['aria-label']==='Копировать пункт со всем содержимым')[0];copy.click();assert.equal(b.content.items.length,3);assert.notEqual(b.content.items[0].id,b.content.items[1].id);assert.equal(changes,1);
});

test('course player menu enforces sequential locks, completion marks, mobile toggle and chapter numbering',async t=>{
 const {createCoursePlayer}=await import('../public/course-player.js?v=nested-lists-55');fakeDOM(t);const c=newCourse();c.navigation={showMenu:true,showChapterNumber:true,mode:'sequential'};c.chapters[0].blocks=[newBlock('text')];c.chapters.push({id:crypto.randomUUID(),title:'Вторая глава',description:'',blocks:[]});
 const player=createCoursePlayer(c);document.body.append(player.element);let buttons=byClass(player.element,'course-menu-chapter');assert.equal(buttons.length,2);assert.equal(buttons[1].getAttribute('disabled'),'');assert.match(byClass(player.element,'course-eyebrow')[0].textContent,/Глава 1 из 2/);buttons[1].click();assert.equal(player.snapshot().current,0);
 byClass(player.element,'chapter-next')[0].click();assert.equal(player.snapshot().current,1);buttons=byClass(player.element,'course-menu-chapter');assert.equal(buttons[0].classList.contains('is-complete'),true);assert.equal(buttons[1].getAttribute('disabled'),undefined);byClass(player.element,'chapter-finish')[0].click();assert.equal(player.snapshot().completed.length,2);
 player.setMobile(true);assert.equal(byClass(player.element,'course-menu')[0].hidden,true);byClass(player.element,'course-menu-toggle')[0].click();assert.equal(byClass(player.element,'course-menu')[0].hidden,false);byClass(player.element,'course-menu-chapter')[0].click();assert.equal(player.snapshot().current,0);assert.equal(byClass(player.element,'course-menu')[0].hidden,true);player.destroy();
});

test('single-course player renders an empty draft and suppresses the menu even in legacy settings',async t=>{
 fakeDOM(t);const {createCoursePlayer}=await import('../public/course-player.js?v=nested-lists-55');const c=newCourse('Тест','single');let player=createCoursePlayer(c);assert.equal(byClass(player.element,'course-player-empty').length,1);assert.equal(player.snapshot(),null);player.destroy();addCourseChapter(c);c.navigation={showMenu:true,showChapterNumber:false,mode:'free'};player=createCoursePlayer(c);assert.equal(byClass(player.element,'course-menu-toggle').length,0);assert.equal(byClass(player.element,'course-menu')[0].hidden,true);player.setMobile(true);assert.equal(byClass(player.element,'course-menu')[0].hidden,true);player.destroy();
});
