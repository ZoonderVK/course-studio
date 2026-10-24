import test from 'node:test';
import assert from 'node:assert/strict';
import {captureViewport,restoreViewport} from '../public/scroll-state.js';
function model(){
 const win={scrollX:0,scrollY:80,scrollTo({left,top}){this.scrollX=left;this.scrollY=top;}};
 const makeBox=(id,scroll)=>({id,scrollTop:scroll,scrollLeft:0,scrollHeight:1800,clientHeight:600,nodes:[],getBoundingClientRect:()=>({top:132-win.scrollY}),querySelectorAll(selector){return this.nodes.filter(n=>selector.startsWith('[')?selector.includes(n.attr):false);}}),canvas=makeBox('canvas',400),properties=makeBox('properties',180);
 const node=(box,id,y,height=250,attr='data-block-id')=>({attr,id,y,height,hasAttribute(key){return key===this.attr;},getAttribute(key){return key===this.attr?this.id:null;},getBoundingClientRect(){return {top:132-win.scrollY+this.y-box.scrollTop,bottom:132-win.scrollY+this.y-box.scrollTop+this.height};}});
 canvas.nodes=[node(canvas,'before',100),node(canvas,'visible',400),node(canvas,'later',800)];properties.nodes=[node(properties,'part-before',10,100,'data-part-id'),node(properties,'part-visible',180,180,'data-part-id')];
 const details={dataset:{uiKey:'part-style:part-visible'},open:true};const doc={getElementById:id=>id==='canvas'?canvas:id==='properties'?properties:null,querySelectorAll:selector=>selector.startsWith('details')?(selector.includes('[open]')?(details.open?[details]:[]):[details]):[...canvas.nodes,...properties.nodes].filter(n=>selector.includes(n.attr))};return {doc,win,canvas,properties,details};
}
test('full editor rebuild preserves visible anchor, sidebar position and expanded nested controls',()=>{
 const m=model(),snapshot=captureViewport(m.doc,m.win);m.canvas.scrollTop=0;m.properties.scrollTop=0;m.details.open=false;m.canvas.nodes[1].y+=120;m.properties.nodes[1].y+=60;restoreViewport(snapshot,m.doc,m.win);assert.equal(m.canvas.scrollTop,520);assert.equal(m.properties.scrollTop,240);assert.equal(m.details.open,true);assert.equal(m.win.scrollY,80);
});
test('removing the visible element falls back without resetting the editor to zero',()=>{const m=model(),snapshot=captureViewport(m.doc,m.win);m.canvas.nodes=m.canvas.nodes.filter(n=>n.id!=='visible');m.canvas.scrollTop=0;restoreViewport(snapshot,m.doc,m.win);assert.equal(m.canvas.scrollTop,400);});
test('on mobile, document scrolling follows the visible content after insertion above it',()=>{
 const win={scrollX:0,scrollY:600,scrollTo({left,top}){this.scrollX=left;this.scrollY=top;}},node={y:620,hasAttribute:k=>k==='data-block-id',getAttribute:()=> 'mobile-block',getBoundingClientRect(){return {top:this.y-win.scrollY,bottom:this.y-win.scrollY+300};}},doc={getElementById:()=>null,querySelectorAll:s=>s.startsWith('details')?[]:[node]};const snapshot=captureViewport(doc,win);node.y+=100;win.scrollY=0;restoreViewport(snapshot,doc,win);assert.equal(win.scrollY,700);
});

test('list item anchors keep the visible item stationary when another item is added above it',()=>{
 const m=model();m.canvas.nodes[1].attr='data-list-item-id';m.canvas.nodes[1].id='visible-item';const snapshot=captureViewport(m.doc,m.win);m.canvas.nodes[1].y+=180;m.canvas.scrollTop=0;restoreViewport(snapshot,m.doc,m.win);assert.equal(m.canvas.scrollTop,580);
});
