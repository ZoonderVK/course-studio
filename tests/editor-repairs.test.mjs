import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHistory,removeBlock} from '../public/history.js';
import {newCourse,newBlock,validateCourse,setCalloutPreset,calloutPresets} from '../public/core.js';
import {sandboxSource,applyCodeMessage,bootCodeSandbox} from '../public/code-runtime.js';

test('course history restores deletion, rich text, reorder and new branches after autosave-like snapshots',()=>{
 const c=newCourse(),a=newBlock('text'),b=newBlock('callout');c.chapters[0].blocks=[a,b];const h=createHistory();h.reset(c);
 a.content.body='С';h.commit(c,{group:'body',at:100});a.content.body='Слово';h.commit(c,{group:'body',at:200});
 a.content.rich={body:[{runs:[{text:'Слово',marks:{bold:true}}]}]};h.commit(c,{group:'format',at:220});
 c.chapters[0].blocks.reverse();h.commit(c);assert.equal(removeBlock(c.chapters[0],a.id),true);h.commit(c);
 const restored=h.undo();assert.deepEqual(restored.chapters[0].blocks.map(x=>x.id),[b.id,a.id]);assert.equal(restored.chapters[0].blocks[1].content.rich.body[0].runs[0].marks.bold,true);
 assert.equal(h.undo().chapters[0].blocks[0].id,a.id);assert.equal(h.undo().chapters[0].blocks[0].content.rich,undefined);
 assert.equal(h.undo().chapters[0].blocks[0].content.body,newBlock('text').content.body);assert.equal(h.canUndo,false);
 assert.equal(h.redo().chapters[0].blocks[0].content.body,'Слово');assert.equal(h.canRedo,true);
 const branch=h.redo();branch.title='Новая ветка';h.commit(branch);assert.equal(h.canRedo,false);assert.equal(h.commit(branch),false);
 assert.equal(removeBlock(branch.chapters[0],'missing'),false);
});
test('history grouping stops at pauses and structural operations; reset and memory bound remain usable',()=>{
 const h=createHistory({limit:2}),c={text:''};h.reset(c);for(let i=1;i<5;i++){c.text=String(i);h.commit(c,{group:'x',at:i*1000});}assert.equal(h.undo().text,'3');assert.equal(h.undo().text,'2');assert.equal(h.undo(),null);
 h.reset({text:'fresh'});assert.equal(h.canRedo,false);assert.equal(h.canUndo,false);
});
test('all callout presets preserve text, rich text and independent style; JSON remains compatible',()=>{
 const c=newCourse(),b=newBlock('callout');c.chapters[0].blocks=[b];b.content.rich={body:[{runs:[{text:'Текст',marks:{italic:true}}]}]};b.style.radius=24;
 const rich=structuredClone(b.content.rich),text=b.content.body;for(const variant of Object.keys(calloutPresets)){setCalloutPreset(b.content,variant);assert.equal(b.content.body,text);assert.deepEqual(b.content.rich,rich);assert.equal(b.style.radius,24);assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(c))),[]);}
 b.content.icon='none';b.content.edge='outline';assert.deepEqual(validateCourse(c),[]);b.content.icon='constructor';assert.ok(validateCourse(c).length);
});
test('code height supports legacy documents, auto and manual modes and rejects invalid settings',()=>{
 const c=newCourse(),b=newBlock('code');c.chapters[0].blocks=[b];assert.equal(b.content.autoHeight,true);delete b.content.autoHeight;assert.deepEqual(validateCourse(c),[]);
 b.content.autoHeight=false;b.content.height=25000;assert.deepEqual(validateCourse(c),[]);b.content.autoHeight='auto';assert.ok(validateCourse(c).length);b.content.autoHeight=true;b.content.height=30001;assert.ok(validateCourse(c).length);
});
test('height messages require both correct source and channel, bounded numbers, and automatic mode',()=>{
 const source={},frame={contentWindow:source,style:{}},event={source,data:{channel:'mine',type:'course-studio:resize',height:99999}};
 assert.equal(applyCodeMessage(frame,event,'mine',true),true);assert.equal(frame.style.height,'30000px');
 for(const wrong of [{...event,source:{}},{...event,data:{...event.data,channel:'other'}},{...event,data:{...event.data,height:NaN}},{...event,data:{...event.data,height:'200'}}])assert.equal(applyCodeMessage(frame,wrong,'mine',true),false);
 assert.equal(applyCodeMessage(frame,event,'mine',false),false);
});
test('sandbox is standalone, accepts CSS/JS wrappers and reports intrinsic height changes',()=>{
 const events={},messages=[],styles=[],scripts=[],callbacks=[],parent={postMessage:m=>messages.push(m)},message={textContent:'Initial'};
 let height=450,written='';const body={children:[],append(n){this.children.push(n);if(n.tagName==='SCRIPT'){scripts.push(n.textContent);vm.runInContext(n.textContent,context);}},getBoundingClientRect:()=>({bottom:height})};
 const document={open(){},write(html){written=html;},close(){},body,head:{prepend:n=>styles.push(n.textContent),append:n=>styles.push(n.textContent)},createElement:tag=>({tagName:tag.toUpperCase(),textContent:''}),querySelector:()=>message,addEventListener(){},fonts:{ready:Promise.resolve()}};
 const context=vm.createContext({document,parent,scrollY:0,addEventListener:(type,fn)=>events[type]=fn,getComputedStyle:()=>({marginBottom:'0'}),requestAnimationFrame:fn=>callbacks.push(fn),ResizeObserver:class{constructor(fn){this.fn=fn;context.resize=fn;}observe(){}},MutationObserver:class{observe(){}}});
 vm.runInContext(`(${bootCodeSandbox.toString()})()`,context);const render={type:'course-studio:render',channel:'abc',html:'<div id="mega-rating-cut">Новость</div>',css:'<style>#mega-rating-cut{animation:fade 1s;color:red}@keyframes fade{to{opacity:1}}</style>',js:'<script>document.querySelector("#message").textContent="Работает"; CourseStudio.complete();</script>'};
 events.message({source:{},data:render});assert.equal(written,'');events.message({source:parent,data:render});
 assert.match(written,/Новость/);assert.match(styles.at(-1),/^#mega-rating-cut/);assert.doesNotMatch(styles.at(-1),/<style>/);assert.equal(message.textContent,'Работает');assert.equal(scripts.length,1);assert.ok(messages.some(m=>m.type==='course-studio:complete'&&m.channel==='abc'));
 callbacks.splice(0).forEach(fn=>fn());assert.equal(messages.at(-1).height,450);height=180;context.resize();callbacks.splice(0).forEach(fn=>fn());assert.equal(messages.at(-1).height,180);
 events.message({source:parent,data:{...render,html:'unexpected'}});assert.match(written,/Новость/);
 const source=sandboxSource();assert.equal((source.match(/<script>/g)||[]).length,1);assert.equal((source.match(/<\/script>/g)||[]).length,1);assert.doesNotMatch(source,/src="\/sandbox/);
});

test('protected HTML sandbox blocks copy and selection while learner input and paste stay usable',()=>{
 const events={},handlers={},styles=[],attrs={};const body={children:[],append(){},getBoundingClientRect:()=>({bottom:100})},parent={postMessage(){}};
 const document={open(){},write(){},close(){},body,documentElement:{setAttribute:(k,v)=>attrs[k]=v},head:{prepend:n=>styles.push(n.textContent),append:n=>styles.push(n.textContent)},createElement:tag=>({tagName:tag.toUpperCase(),textContent:''}),addEventListener:(type,fn)=>handlers[type]=fn};
 const context=vm.createContext({document,parent,addEventListener:(type,fn)=>events[type]=fn,requestAnimationFrame(){},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}}});
 vm.runInContext(`(${bootCodeSandbox.toString()})()`,context);events.message({source:parent,data:{type:'course-studio:render',channel:'protected',html:'Text',protectText:true}});
 assert.equal(attrs['data-copy-protected'],'true');assert.match(styles.at(-1),/user-select:none!important/);
 const fire=(type,extra={})=>{let blocked=false;handlers[type]({target:{closest:()=>null},preventDefault:()=>blocked=true,stopImmediatePropagation(){},...extra});return blocked;};
 assert.equal(fire('copy'),true);assert.equal(fire('cut'),true);assert.equal(fire('selectstart'),true);assert.equal(fire('contextmenu'),true);assert.equal(fire('keydown',{ctrlKey:true,key:'c'}),true);assert.equal(fire('keydown',{ctrlKey:true,key:'a'}),true);
 const input={closest:()=>({})};assert.equal(fire('selectstart',{target:input}),false);assert.equal(fire('keydown',{target:input,ctrlKey:true,key:'a'}),false);assert.equal(fire('keydown',{target:input,ctrlKey:true,key:'v'}),false);assert.equal(fire('keydown',{target:input,key:'a'}),false);
});

test('sandbox completion accepts only the correct frame/channel, including fixed-height blocks',()=>{const source={},frame={contentWindow:source,style:{}},event={source,data:{type:'course-studio:complete',channel:'mine'}};let completed=0;assert.equal(applyCodeMessage(frame,event,'mine',false,()=>completed++),true);assert.equal(completed,1);for(const wrong of [{...event,source:{}},{...event,data:{...event.data,channel:'other'}},{...event,data:{...event.data,type:'arbitrary'}}])assert.equal(applyCodeMessage(frame,wrong,'mine',true,()=>completed++),false);assert.equal(applyCodeMessage(frame,event,'mine',true),false);assert.equal(completed,1);});
