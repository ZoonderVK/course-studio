import test from 'node:test';
import assert from 'node:assert/strict';
import {newCourse,newBlock,newPhoto,validateCourse,photoShares,listColumnCount,groupedBlocks,insertBlockBefore,contentTarget,courseMediaEntries,remapCourseMedia} from '../public/core.js?v=nested-lists-55';
import {renderBlock,renderChapter} from '../public/renderer.js';
import {uploadPhotos,photoUploadCapacity} from '../public/photo-upload.js';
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
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}
 querySelectorAll(selector){return find(this,n=>n!==this&&selector.startsWith('.')&&n.className.split(' ').includes(selector.slice(1)));}querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 get isConnected(){return this===globalThis.document?.body||!!this.parentNode?.isConnected;}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}set textContent(v){this._text=String(v);this.children=[];}
}
const find=(root,check)=>[root,...root.children.flatMap(n=>find(n,()=>true))].filter(check);
function fakeDOM(t){const oldDocument=globalThis.document,oldNode=globalThis.Node;globalThis.Node=N;const body=new N('body');globalThis.document={body,createElement:tag=>new N(tag),createElementNS:(_,tag)=>new N(tag),createTextNode:text=>new N('',text)};t.after(()=>{globalThis.document=oldDocument;globalThis.Node=oldNode;});return body;}
const byClass=(root,name)=>find(root,n=>n.className.split(' ').includes(name));

test('card column choices retain backward compatibility and cap incomplete rows',()=>{
 for(const columns of [2,3,4])for(const count of [1,2,3,4,5,8])assert.equal(listColumnCount(count,columns),Math.min(count,columns));
 const c=newCourse(),b=newBlock('list');c.chapters[0].blocks=[b];for(const columns of [2,3,4]){b.content.columns=columns;assert.deepEqual(validateCourse(c),[]);}delete b.content.columns;assert.deepEqual(validateCourse(c),[]);b.content.columns=5;assert.ok(validateCourse(c).length);
});
test('block insertion preserves exact position, existing identities and chapter boundaries; catalogue groups all registered types',()=>{
 const c=newCourse(),ch=c.chapters[0],a=newBlock('text'),b=newBlock('text'),mid=newBlock('divider'),first=newBlock('image'),last=newBlock('list');ch.blocks=[a,b];
 assert.equal(insertBlockBefore(ch,mid,b.id),true);insertBlockBefore(ch,first,a.id);insertBlockBefore(ch,last);assert.deepEqual(ch.blocks,[first,a,mid,b,last]);assert.equal(insertBlockBefore(ch,a),false);
 const groups=groupedBlocks();assert.deepEqual(groups.slice(0,4).map(([name])=>name),['Текст и списки','Изображения','Интерактивы','Код и встраивание']);assert.equal(groups.find(([n])=>n==='Изображения')[1].filter(b=>['image','images-two','images-three'].includes(b.type)).length,3);assert.ok(groups.find(([n])=>n==='Интерактивы')[1].some(b=>b.type==='carousel'));
 ch.blocks=Array.from({length:500},()=>newBlock('text'));assert.equal(insertBlockBefore(ch,newBlock('text')),false);
});
test('photo row proportions and all image references survive JSON and remapping',()=>{
 const c=newCourse(),asset='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';c.assets=[{id:asset,name:'x.png',mime:'image/png'}];c.chapters[0].blocks=['images-two','images-three','carousel'].map(newBlock);
 for(const b of c.chapters[0].blocks)for(const photo of b.content.items){photo.src='asset:'+asset;photo.caption='Подпись';}
 c.chapters[0].blocks[1].content.items[1].weight=2;c.chapters[0].blocks[2].required=true;
 assert.deepEqual(photoShares(c.chapters[0].blocks[1].content.items),[25,50,25]);assert.deepEqual(validateCourse(c),[]);assert.equal(courseMediaEntries(c).filter(e=>e.holder[e.key]==='asset:'+asset).length,6);
 assert.equal(contentTarget(c.chapters[0].blocks[1].content,'items.1.caption').holder,c.chapters[0].blocks[1].content.items[1]);const copy=JSON.parse(JSON.stringify(c));remapCourseMedia(copy,new Map([[asset,other]]));copy.assets[0].id=other;assert.deepEqual(validateCourse(copy),[]);assert.equal(courseMediaEntries(copy).filter(e=>e.holder[e.key]==='asset:'+other).length,6);
 for(const type of ['images-two','images-three','carousel'])for(const content of [null,{}, {items:[null]}]){const doc=newCourse(),block=newBlock(type);block.content=content;doc.chapters[0].blocks=[block];assert.doesNotThrow(()=>validateCourse(doc));assert.ok(validateCourse(doc).length);}
});
test('one selection uploads 20 carousel files in order and reuses identical assets without duplicating bytes',async()=>{
 const content=newBlock('carousel').content,assets=new Set(),progress=[];let changes=0;
 const result=await uploadPhotos({files:Array.from({length:20},(_,i)=>({name:'photo-'+i+'.png'})),content,carousel:true,upload:async file=>({id:file.name.endsWith('0.png')?'same':file.name}),onAsset:asset=>assets.add(asset.id),onChange:()=>changes++,onProgress:n=>progress.push(n)});
 assert.equal(result.success,20);assert.equal(content.items.length,20);assert.equal(changes,20);assert.equal(new Set(content.items.map(i=>i.id)).size,20);assert.equal(content.items[0].src,content.items[10].src);assert.equal(content.items[19].alt,'photo-19.png');assert.equal(progress.at(-1),20);assert.equal(assets.size,19);
});
test('batch upload bounds, partial errors and navigation cancellation do not overwrite unrelated content',async()=>{
 const content=newBlock('images-two').content,files=[{name:'bad.png'},{name:'good.png'}];let writes=0;
 assert.equal(photoUploadCapacity(content,false),2);await assert.rejects(uploadPhotos({files:[...files,files[0]],content,carousel:false}),/не больше/);
 const result=await uploadPhotos({files,content,carousel:false,upload:async file=>{if(file.name==='bad.png')throw Error('bad');return {id:'ok'};},onAsset(){},onChange(){writes++;}});assert.equal(result.success,1);assert.equal(result.errors.length,1);assert.equal(content.items[0].src,'');assert.equal(content.items[1].src,'asset:ok');assert.equal(writes,1);
 let active=true;const cancelled=await uploadPhotos({files,content:newBlock('carousel').content,carousel:true,upload:async()=>{active=false;return {id:'x'};},isCurrent:()=>active,onAsset(){throw Error('must not run');},onChange(){throw Error('must not run');}});assert.equal(cancelled.cancelled,true);assert.equal(cancelled.success,0);
});
test('photo row renderer preserves relative widths and editable captions',t=>{
 fakeDOM(t);const c=newCourse(),b=newBlock('images-three');b.content.items[1].weight=2;const node=renderBlock(b,c.theme,{editing:true});assert.equal(byClass(node,'photo-grid')[0].style.gridTemplateColumns,'minmax(0,1fr) minmax(0,2fr) minmax(0,1fr)');assert.equal(byClass(node,'photo-cell').length,3);assert.equal(find(node,n=>n.attributes['data-rich-path']==='items.1.caption')[0].attributes.contenteditable,'true');
});
test('carousel loops in both directions and supports swipe, while required study waits for every slide',async t=>{
 const body=fakeDOM(t);t.mock.timers.enable({apis:['setTimeout']});const c=newCourse(),b=newBlock('carousel');b.required=true;b.content.items.push(newPhoto(),newPhoto());c.chapters[0].blocks=[b,newBlock('text')];c.chapters[0].blocks[1].content.body='Скрытая концовка';const study=createStudySession(),page=renderChapter(c,c.chapters[0],{studySession:study});body.append(page);await Promise.resolve();
 const root=byClass(page,'image-carousel')[0],counter=byClass(root,'carousel-counter')[0],arrows=byClass(root,'carousel-arrow');assert.equal(counter.textContent,'1 / 3');assert.equal(page.textContent.includes('Скрытая концовка'),false);
 t.mock.timers.tick(350);assert.equal(study.status(b).visited.size,1);
 arrows[1].click();t.mock.timers.tick(420);t.mock.timers.tick(350);assert.equal(counter.textContent,'2 / 3');assert.equal(study.status(b).visited.size,2);
 const viewport=byClass(root,'carousel-viewport')[0];viewport.listeners.pointerdown[0]({pointerId:1,button:0,clientX:100,clientY:50,target:viewport});viewport.listeners.pointerup[0]({pointerId:1,clientX:20,clientY:55});t.mock.timers.tick(420);t.mock.timers.tick(350);assert.equal(counter.textContent,'3 / 3');assert.equal(study.status(b).complete,true);assert.equal(page.textContent.includes('Скрытая концовка'),false);t.mock.timers.tick(650);assert.equal(page.textContent.includes('Скрытая концовка'),true);
 arrows[1].click();t.mock.timers.tick(420);assert.equal(counter.textContent,'1 / 3');assert.equal(byClass(root,'carousel-track')[0].style.transform,'translateX(-100%)');arrows[0].click();t.mock.timers.tick(420);assert.equal(counter.textContent,'3 / 3');assert.equal(byClass(root,'carousel-track')[0].style.transform,'translateX(-300%)');
});

test('a required carousel does not credit a slide before its image has loaded',async t=>{
 const body=fakeDOM(t);t.mock.timers.enable({apis:['setTimeout']});const c=newCourse(),b=newBlock('carousel');b.required=true;b.content.items[0].src='https://example.org/photo.png';const study=createStudySession(),block=renderBlock(b,c.theme,{studySession:study});body.append(block);await Promise.resolve();await Promise.resolve();t.mock.timers.tick(1000);assert.equal(study.status(b).visited.size,0);
 const image=find(block,n=>n.tagName==='IMG')[0];assert.equal(typeof image.onload,'function');image.onload();await Promise.resolve();await Promise.resolve();t.mock.timers.tick(349);assert.equal(study.status(b).visited.size,0);t.mock.timers.tick(1);assert.equal(study.status(b).complete,true);
});

test('required carousel credits only visible slides in an active browser tab',async t=>{
 const body=fakeDOM(t);t.mock.timers.enable({apis:['setTimeout']});const old=globalThis.IntersectionObserver;let intersect;globalThis.IntersectionObserver=class{constructor(fn){intersect=fn;}observe(){}disconnect(){}};t.after(()=>globalThis.IntersectionObserver=old);
 const events={};document.visibilityState='visible';document.addEventListener=(name,fn)=>events[name]=fn;const c=newCourse(),b=newBlock('carousel');b.required=true;b.content.items.push(newPhoto());const study=createStudySession(),node=renderBlock(b,c.theme,{studySession:study});body.append(node);await Promise.resolve();t.mock.timers.tick(1000);assert.equal(study.status(b).visited.size,0);
 intersect([{isIntersecting:true}]);t.mock.timers.tick(350);assert.equal(study.status(b).visited.size,1);byClass(node,'carousel-arrow')[1].click();document.visibilityState='hidden';events.visibilitychange();t.mock.timers.tick(1000);assert.equal(study.status(b).visited.size,1);document.visibilityState='visible';events.visibilitychange();t.mock.timers.tick(350);assert.equal(study.status(b).complete,true);
});

test('photo rows render independent rich bodies in the authored DOM order without editor controls in playback',t=>{
 fakeDOM(t);const course=newCourse(),block=newBlock('images-two');Object.assign(block.content.items[0],{body:'Сверху',textPosition:'above',caption:'Подпись',rich:{body:[{runs:[{text:'Сверху',marks:{bold:true}}]}]}});Object.assign(block.content.items[1],{body:'Снизу',textPosition:'below'});
 const node=renderBlock(block,course.theme),cells=byClass(node,'photo-cell');assert.equal(cells[0].children[0].getAttribute('data-rich-path'),'items.0.body');assert.equal(cells[0].children[1].tagName,'FIGURE');assert.equal(cells[1].children[0].tagName,'FIGURE');assert.equal(cells[1].children[1].getAttribute('data-rich-path'),'items.1.body');assert.equal(byClass(node,'unit-author-tools').length,0);assert.ok(find(cells[0],n=>n.tagName==='STRONG').length);assert.match(cells[0].textContent,/Подпись/);
});
