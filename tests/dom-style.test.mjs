import test from 'node:test';
import assert from 'node:assert/strict';
import {el} from '../public/dom.js';
// CSSStyleDeclaration custom properties must enter the declaration map via setProperty.
// Assigning style['--x'] creates an expando, which does not affect CSS layout.
test('DOM helper writes custom properties as CSS declarations and regular styles as IDL properties',t=>{
 const oldDoc=globalThis.document,oldNode=globalThis.Node,declarations=new Map(),attrs={};class Element{constructor(){this.style={setProperty:(k,v)=>declarations.set(k,v)};}setAttribute(k,v){attrs[k]=v;}append(){}}
 globalThis.Node=Element;globalThis.document={createElement:()=>new Element()};t.after(()=>{globalThis.document=oldDoc;globalThis.Node=oldNode;});
 const node=el('div',{style:{'--columns':3,'--list-columns':4,'--image-width':'80%','--divider-thickness':'2px','--divider-color':'#123456',width:'90%',paddingTop:'20px'}});
 assert.deepEqual(Object.fromEntries(declarations),{'--columns':'3','--list-columns':'4','--image-width':'80%','--divider-thickness':'2px','--divider-color':'#123456'});assert.equal(node.style.width,'90%');assert.equal(node.style.paddingTop,'20px');assert.equal(Object.hasOwn(node.style,'--columns'),false);
});
