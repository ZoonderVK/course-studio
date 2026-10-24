import test from 'node:test';
import assert from 'node:assert/strict';
import {newCourse,newBlock,newAccordionPart,duplicateAccordionItem,validateCourse,mediaUsage,remapCourseMedia,contentTarget} from '../public/core.js?v=nested-lists-55';
import {renderBlock,renderChapter} from '../public/renderer.js';
import {createStudySession} from '../public/study.js?v=nested-lists-55';
class N {
 constructor(tag='',text=''){this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.attributes={};this.dataset={};this.listeners={};this._text=text;this.style={setProperty(k,v){this[k]=v;}};this.hidden=false;}
 get className(){return this.attributes.class||'';}set className(v){this.attributes.class=v;}
 get classList(){return {remove:(...names)=>{this.className=this.className.split(' ').filter(c=>!names.includes(c)).join(' ');},contains:c=>this.className.split(' ').includes(c),add:c=>{if(!this.className.split(' ').includes(c))this.className+=' '+c;},toggle:(c,on)=>{const set=new Set(this.className.split(' ').filter(Boolean));if(on??!set.has(c))set.add(c);else set.delete(c);this.className=[...set].join(' ');}};}
 setAttribute(k,v){this.attributes[k]=String(v);if(k==='hidden')this.hidden=true;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=String(v);}
 hasAttribute(k){return Object.hasOwn(this.attributes,k);}
 getAttribute(k){return this.attributes[k];}
 append(...children){for(const c of children){this.children.push(c);c.parentNode=this;}}prepend(...children){for(const c of children.reverse()){this.children.unshift(c);c.parentNode=this;}}
 replaceChildren(...children){this.children=[];this.append(...children);}addEventListener(type,fn){(this.listeners[type]||=[]).push(fn);}click(){for(const fn of this.listeners.click||[])fn({});}
 focus(){this.focused=true;}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}
 querySelectorAll(selector){return find(this,n=>n!==this&&selector.startsWith('.')&&n.className.split(' ').includes(selector.slice(1)));}querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 get isConnected(){return this===globalThis.document?.body||!!this.parentNode?.isConnected;}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}set textContent(v){this._text=String(v);this.children=[];}
}
const find=(root,check)=>[root,...root.children.flatMap(n=>find(n,()=>true))].filter(check);
function fakeDOM(t){const oldDocument=globalThis.document,oldNode=globalThis.Node;globalThis.Node=N;const body=new N('body');globalThis.document={body,createElement:tag=>new N(tag),createElementNS:(_,tag)=>new N(tag),createTextNode:text=>new N('',text)};t.after(()=>{globalThis.document=oldDocument;globalThis.Node=oldNode;});return body;}
const byClass=(root,name)=>find(root,n=>n.className.split(' ').includes(name));


test('tabs share composite accordion content, individual styles, media references and copy behavior',()=>{
 const c=newCourse(),b=newBlock('tabs'),asset='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';c.chapters[0].blocks=[b];c.assets=[{id:asset,name:'diagram.png',mime:'image/png'}];b.required=true;
 const image=newAccordionPart('image');image.src='asset:'+asset;image.layout='left';image.body='Пояснение';const callout=newAccordionPart('callout');callout.style={surface:'#ffeebb',radius:20};b.content.items[0].parts.push(image,newAccordionPart('list'),callout);b.content.items[0].title='Очень длинный заголовок '.repeat(20);assert.ok(b.content.items[0].title.length<=500);
 for(const placement of ['top','left']){b.content.placement=placement;assert.deepEqual(validateCourse(c),[]);}
 assert.equal(mediaUsage(c,'asset:'+asset).length,1);const copy=JSON.parse(JSON.stringify(c));remapCourseMedia(copy,new Map([[asset,other]]));copy.assets[0].id=other;assert.deepEqual(validateCourse(copy),[]);assert.equal(mediaUsage(copy,'asset:'+other).length,1);assert.equal(contentTarget(b.content,'items.0.parts.1.body').holder,image);
 assert.equal(duplicateAccordionItem(b.content,0),true);assert.notEqual(b.content.items[0].id,b.content.items[1].id);assert.notEqual(b.content.items[0].parts[1].id,b.content.items[1].parts[1].id);assert.equal(mediaUsage(c,'asset:'+asset).length,2);
 for(const invalid of [null,{}, {placement:'bottom',items:[]},{placement:'top',items:[]},{placement:'top',items:[null]}]){b.content=invalid;assert.doesNotThrow(()=>validateCourse(c));assert.ok(validateCourse(c).length);}
});
test('horizontal headers page three at a time, expose selected state and support keyboard navigation',t=>{
 fakeDOM(t);const c=newCourse(),b=newBlock('tabs');b.content.items.push(...newBlock('tabs').content.items);b.content.items[5].parts[0].body='Контент шестой вкладки';const node=renderBlock(b,c.theme),headers=byClass(node,'etp-tab'),arrows=byClass(node,'etp-scroll-arrow'),track=byClass(node,'etp-tab-track')[0];
 assert.equal(headers.length,6);assert.equal(track.style['--visible-tabs'],'3');assert.equal(headers[0].attributes['aria-selected'],'true');assert.equal(headers[3].inert,true);
 arrows[1].click();assert.equal(track.style.transform,'translateX(-33.333333333333336%)');headers[5].click();assert.equal(track.style.transform,'translateX(-100%)');assert.equal(headers[5].attributes['aria-selected'],'true');assert.equal(headers[0].attributes['aria-selected'],'false');assert.ok(node.textContent.includes('Контент шестой вкладки'));assert.equal(arrows[1].disabled,true);
 track.listeners.keydown[0]({key:'ArrowRight',preventDefault(){}});assert.equal(headers[0].attributes['aria-selected'],'true');assert.equal(headers[0].focused,true);assert.equal(track.style.transform,'translateX(0%)');
 const small=renderBlock(newBlock('tabs'),c.theme);assert.equal(byClass(small,'etp-scroll-arrow').every(n=>n.hidden),true);
});
test('left tabs retain a vertical tablist, all headers and current composite editing controls',t=>{
 fakeDOM(t);const c=newCourse(),b=newBlock('tabs');b.content.placement='left';b.content.items[0].parts.push(newAccordionPart('callout'));const node=renderBlock(b,c.theme,{editing:true});assert.equal(byClass(node,'etp-tab-track')[0].attributes['aria-orientation'],'vertical');assert.ok(byClass(node,'etp-left').length);assert.equal(byClass(node,'etp-scroll-arrow').every(n=>n.hidden),true);assert.equal(byClass(node,'etp-tab').some(n=>n.inert),false);assert.ok(byClass(node,'accordion-part-drag').length>=2);assert.equal(find(node,n=>n.attributes['data-rich-path']==='items.0.title')[0].attributes.contenteditable,'true');
});
test('required tabs reveal later content only after every tab has been viewed; revisits do not duplicate progress',async t=>{
 const body=fakeDOM(t);t.mock.timers.enable({apis:['setTimeout']});const c=newCourse(),b=newBlock('tabs');b.required=true;c.chapters[0].blocks=[b,newBlock('text')];c.chapters[0].blocks[1].content.body='Скрытый материал';const study=createStudySession(),page=renderChapter(c,c.chapters[0],{studySession:study});body.append(page);await Promise.resolve();const tabs=byClass(page,'etp-tab');assert.equal(page.textContent.includes('Скрытый материал'),false);t.mock.timers.tick(350);assert.equal(study.status(b).visited.size,1);
 tabs[1].click();t.mock.timers.tick(100);tabs[0].click();t.mock.timers.tick(350);assert.equal(study.status(b).visited.size,1);tabs[1].click();t.mock.timers.tick(350);assert.equal(study.status(b).visited.size,2);assert.equal(tabs[1].children[1].hidden,false);tabs[2].click();t.mock.timers.tick(350);assert.equal(study.status(b).complete,true);assert.equal(page.textContent.includes('Скрытый материал'),false);t.mock.timers.tick(650);assert.equal(page.textContent.includes('Скрытый материал'),true);
 const reopened=renderChapter(c,c.chapters[0],{studySession:study});assert.equal(reopened.textContent.includes('Скрытый материал'),true);
});

function phoneQuery(t,matches=true){const old=globalThis.matchMedia,query={matches,listeners:{},addEventListener(name,fn){this.listeners[name]=fn;},removeEventListener(){}};globalThis.matchMedia=()=>query;t.after(()=>globalThis.matchMedia=old);return query;}
test('phone top layout shows one tab and arrows activate its content, with a counter and bottom next action',t=>{
 fakeDOM(t);phoneQuery(t);const c=newCourse(),b=newBlock('tabs');b.content.items[1].parts[0].body='Материал второй';const node=renderBlock(b,c.theme),root=byClass(node,'etp-tabs')[0],arrows=byClass(node,'etp-scroll-arrow'),headers=byClass(node,'etp-tab'),track=byClass(node,'etp-tab-track')[0],counter=byClass(node,'etp-mobile-counter')[0],bottom=byClass(node,'etp-next-tab')[0];
 assert.ok(root.classList.contains('etp-phone'));assert.equal(track.style['--visible-tabs'],'1');assert.equal(headers[1].inert,true);assert.equal(counter.textContent,'1 из 3');assert.equal(arrows[0].disabled,true);arrows[1].click();assert.equal(counter.textContent,'2 из 3');assert.ok(byClass(node,'etp-panel-body')[0].textContent.includes('Материал второй'));assert.equal(headers[1].attributes['aria-selected'],'true');assert.equal(track.style.transform,'translateX(-100%)');bottom.click();assert.equal(counter.textContent,'3 из 3');assert.equal(bottom.hidden,true);assert.equal(arrows[1].disabled,true);
});
test('phone left layout opens a full-width selector, closes after selection and keeps viewed marks',async t=>{
 const body=fakeDOM(t);phoneQuery(t);t.mock.timers.enable({apis:['setTimeout']});const c=newCourse(),b=newBlock('tabs');b.content.placement='left';b.required=true;const study=createStudySession(),node=renderBlock(b,c.theme,{studySession:study});body.append(node);await Promise.resolve();t.mock.timers.tick(350);
 const navigation=byClass(node,'etp-navigation')[0],picker=byClass(node,'etp-mobile-picker')[0],trigger=byClass(node,'etp-mobile-trigger')[0],choices=byClass(node,'etp-mobile-choice'),list=byClass(node,'etp-mobile-choices')[0];assert.equal(navigation.hidden,true);assert.equal(picker.hidden,false);assert.equal(choices[0].children[1].hidden,false);assert.equal(choices[1].children[1].hidden,true);trigger.click();assert.equal(trigger.attributes['aria-expanded'],'true');assert.equal(list.hidden,false);choices[2].click();assert.equal(list.hidden,true);assert.equal(trigger.attributes['aria-expanded'],'false');assert.equal(choices[2].attributes['aria-pressed'],'true');assert.equal(byClass(node,'etp-mobile-counter')[0].textContent,'3 из 3');t.mock.timers.tick(350);assert.equal(study.status(b).visited.size,2);assert.equal(choices[2].children[1].hidden,false);assert.equal(study.status(b).complete,false);
});
test('switching device widths retains selected tab and mandatory progress without rebuilding the block',async t=>{
 const body=fakeDOM(t),query=phoneQuery(t);t.mock.timers.enable({apis:['setTimeout']});const c=newCourse(),b=newBlock('tabs');b.required=true;const study=createStudySession(),node=renderBlock(b,c.theme,{studySession:study});body.append(node);await Promise.resolve();t.mock.timers.tick(350);byClass(node,'etp-scroll-arrow')[1].click();t.mock.timers.tick(350);assert.equal(study.status(b).visited.size,2);
 query.matches=false;query.listeners.change();assert.equal(byClass(node,'etp-tabs')[0].classList.contains('etp-phone'),false);assert.equal(byClass(node,'etp-tab-track')[0].style['--visible-tabs'],'3');assert.equal(byClass(node,'etp-tab')[1].attributes['aria-selected'],'true');assert.equal(byClass(node,'etp-mobile-counter')[0].hidden,true);query.matches=true;query.listeners.change();assert.equal(byClass(node,'etp-tab-track')[0].style['--visible-tabs'],'1');assert.equal(byClass(node,'etp-mobile-counter')[0].textContent,'2 из 3');assert.equal(study.status(b).visited.size,2);
});
test('phone preview width enables the compact layout even with a desktop media query',async t=>{
 const body=fakeDOM(t);phoneQuery(t,false);const old=globalThis.ResizeObserver;let resized;globalThis.ResizeObserver=class{constructor(fn){resized=fn;}observe(){}disconnect(){}};t.after(()=>globalThis.ResizeObserver=old);const c=newCourse(),node=renderBlock(newBlock('tabs'),c.theme),root=byClass(node,'etp-tabs')[0];root.clientWidth=360;body.append(node);await Promise.resolve();assert.equal(root.classList.contains('etp-phone'),true);root.clientWidth=700;resized();assert.equal(root.classList.contains('etp-phone'),false);
});
