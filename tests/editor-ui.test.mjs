import test from 'node:test';
import assert from 'node:assert/strict';
import {reorderChapter,readSidebarPreference,writeSidebarPreference,bindChapterDrag} from '../public/editor-ui.js';
const chapters=()=>['a','b','c','d'].map(id=>({id,blocks:[{id:id+'-block'}]}));
test('chapter moves before/after targets in either direction preserve chapter contents',()=>{
 for(const [from,to,placement,want]of [['a','c','after','bcad'],['d','b','before','adbc'],['b','d','after','acdb'],['c','a','before','cabd']]){
  const items=chapters(),chapter=items.find(x=>x.id===from);assert.equal(reorderChapter(items,from,to,placement),true);assert.equal(items.map(x=>x.id).join(''),want);assert.equal(items.find(x=>x.id===from),chapter);assert.equal(chapter.blocks[0].id,from+'-block');
 }
});
test('same, missing and adjacent unchanged moves do not mark the document dirty',()=>{
 const items=chapters();for(const args of [['a','a'],['missing','b'],['a','missing'],['a','b','before'],['c','b','after'],['a','c','invalid']])assert.equal(reorderChapter(items,...args),false);assert.equal(items.map(x=>x.id).join(''),'abcd');
});
test('sidebar preference persists both expanded and compact states and tolerates blocked storage',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};assert.equal(readSidebarPreference(storage),false);writeSidebarPreference(storage,true);assert.equal(readSidebarPreference(storage),true);writeSidebarPreference(storage,false);assert.equal(readSidebarPreference(storage),false);
 const blocked={getItem(){throw Error();},setItem(){throw Error();}};assert.equal(readSidebarPreference(blocked),false);assert.doesNotThrow(()=>writeSidebarPreference(blocked,true));
});
test('pointer gesture moves only on drop and Escape cancels without changing order',()=>{
 const events={},rows=['a','b','c'].map((id,index)=>({dataset:{chapterId:id},classList:{add(){},remove(){}},getBoundingClientRect:()=>({top:index*100,bottom:(index+1)*100,height:100})}));
 const list={addEventListener:(name,fn)=>events[name]=fn,querySelectorAll:()=>rows,contains:r=>rows.includes(r),classList:{add(){},remove(){}},getBoundingClientRect:()=>({left:0,right:500,top:0,bottom:300})};
 const handle={closest:()=>rows[0],setPointerCapture(){},releasePointerCapture(){},setAttribute(){},focus(){}};const target={closest:()=>handle};const moves=[];
 globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
 bindChapterDrag(list,(...args)=>moves.push(args));
 const e=(x,y)=>({pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y,target,preventDefault(){}});
 events.pointerdown(e(10,50));events.pointermove(e(10,260));assert.equal(moves.length,0);events.pointerup(e(10,260));assert.deepEqual(moves,[['a','c','after']]);
 events.pointerdown(e(10,50));events.pointermove(e(10,260));events.keydown({key:'Escape',preventDefault(){}});events.pointerup(e(10,260));assert.equal(moves.length,1);
 events.pointerdown(e(10,50));events.pointermove(e(10,52));events.pointerup(e(10,52));assert.equal(moves.length,1);
 delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;
});

test('nested drag lists ignore descendant rows and move only direct children of their own list',()=>{
 const events={},moves=[],list={addEventListener:(name,fn)=>events[name]=fn,classList:{add(){},remove(){}},getBoundingClientRect:()=>({left:0,right:500,top:0,bottom:300})};
 const make=(id,top,parent)=>({parentElement:parent,dataset:{partId:id},classList:{add(){},remove(){}},getBoundingClientRect:()=>({top,bottom:top+100,height:100})}),a=make('a',0,list),b=make('b',200,list),nested=make('nested',100,a);list.querySelectorAll=()=>[a,nested,b];list.contains=()=>true;
 const handle=row=>({closest:()=>row,setPointerCapture(){},releasePointerCapture(){},setAttribute(){},focus(){}}),own=handle(a),inner=handle(nested);let current=inner;const e=y=>({pointerId:1,button:0,clientX:20,clientY:y,target:{closest:()=>current},preventDefault(){}});
 globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};bindChapterDrag(list,(...args)=>moves.push(args),{rowSelector:'.part',handleSelector:'.grip',idKey:'partId',directChildren:true});events.pointerdown(e(50));events.pointermove(e(270));events.pointerup(e(270));assert.equal(moves.length,0);current=own;events.pointerdown(e(50));events.pointermove(e(270));events.pointerup(e(270));assert.deepEqual(moves,[['a','b','after']]);delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;
});

test('card dragging hit-tests both axes within a row and between rows',()=>{
 const events={},list={addEventListener:(name,fn)=>events[name]=fn,classList:{add(){},remove(){}},getBoundingClientRect:()=>({left:0,right:600,top:0,bottom:320})},rows=['a','b','c','d','e'].map((id,i)=>{const left=(i%4)*150,top=Math.floor(i/4)*160;return {parentElement:list,dataset:{itemId:id},classList:{add(){},remove(){}},getBoundingClientRect:()=>({left,right:left+140,top,bottom:top+150,width:140,height:150})};});list.querySelectorAll=()=>rows;list.contains=()=>true;
 const handle={closest:()=>rows[0],setPointerCapture(){},releasePointerCapture(){},setAttribute(){},focus(){}},moves=[],e=(x,y)=>({pointerId:1,button:0,clientX:x,clientY:y,target:{closest:()=>handle},preventDefault(){}});
 globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
 bindChapterDrag(list,(...args)=>moves.push(args),{rowSelector:'.card',handleSelector:'.grip',idKey:'itemId',directChildren:true,grid:true});
 events.pointerdown(e(10,50));events.pointermove(e(430,50));events.pointerup(e(430,50));assert.deepEqual(moves.at(-1),['a','c','after']);
 events.pointerdown(e(10,50));events.pointermove(e(310,50));events.pointerup(e(310,50));assert.deepEqual(moves.at(-1),['a','c','before']);
 events.pointerdown(e(10,50));events.pointermove(e(60,290));events.pointerup(e(60,290));assert.deepEqual(moves.at(-1),['a','e','after']);
 delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;
});
