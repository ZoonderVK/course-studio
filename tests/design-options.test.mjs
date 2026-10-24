import test from 'node:test';import assert from 'node:assert/strict';
import {newCourse,newBlock,themes,validateCourse,validateStyle,mediaUsage,remapCourseMedia} from '../public/core.js?v=nested-lists-55';
import {renderBlock,applyTheme} from '../public/renderer.js';
import {applyPageBackground,surfaceColor} from '../public/design.js';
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


test('legacy styles validate and four transparent themes support bounded design settings',()=>{
 const c=newCourse();for(const theme of Object.values(themes)){c.theme={...theme};assert.deepEqual(validateCourse(c),[]);}assert.equal(['air','meadow','sky','quest'].filter(k=>themes[k].surfaceOpacity===0&&themes[k].padding>=24).length,4);
 c.theme={...themes.calm,widthMode:'full',surfaceOpacity:35,backgroundMode:'gradient',gradientColor:'#aabbcc',gradientAngle:120};const b=newBlock('image');b.content.layout='hero';b.content.overlayColor='#123456';b.content.overlayOpacity=67;b.style={contentWidth:1600,widthMode:'fixed',surfaceOpacity:0};c.chapters[0].blocks=[b];assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(c))),[]);
 for(const style of [{surfaceOpacity:-1},{surfaceOpacity:101},{widthMode:'100vw'},{backgroundMode:'url(x)'},{textureSrc:'javascript:alert(1)'},{gradientColor:'red'},{textureSize:0},{textureOpacity:101},{textureRepeat:'unsafe'},{contentWidth:239}])assert.equal(validateStyle(style,true),false);b.content.overlayOpacity=101;assert.ok(validateCourse(c).length);
});
test('texture media participates in library usage and import remapping',()=>{
 const c=newCourse(),id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';c.assets=[{id,name:'texture.png',mime:'image/png'}];Object.assign(c.theme,{backgroundMode:'texture',texturePreset:'custom',textureSrc:'asset:'+id});assert.equal(mediaUsage(c,'asset:'+id).length,1);assert.deepEqual(validateCourse(c),[]);remapCourseMedia(c,new Map([[id,other]]));c.assets[0].id=other;assert.equal(c.theme.textureSrc,'asset:'+other);assert.deepEqual(validateCourse(c),[]);
});
test('gradients and all five textures render; block opacity preserves opaque control colors',t=>{
 fakeDOM(t);const c=newCourse(),node=new N('div');applyTheme(node,{...c.theme,surfaceOpacity:0,widthMode:'full'});assert.equal(node.style['--surface'],c.theme.surface);assert.equal(node.style['--block-surface'],c.theme.surface+'00');assert.equal(node.style['--content-width'],'100%');assert.equal(surfaceColor('#123456',50),'#12345680');applyPageBackground(node,{...c.theme,backgroundMode:'gradient',gradientAngle:90,gradientColor:'#123456'});assert.ok(node.style.backgroundImage.includes('90deg'));
 for(const texturePreset of ['learning','skills','play','growth','team']){applyPageBackground(node,{...c.theme,backgroundMode:'texture',texturePreset,textureOpacity:20,textureRepeat:'repeat-x',textureSize:240});const layers=byClass(node,'course-texture');assert.equal(layers.length,1);assert.equal(layers[0].style.backgroundImage,'url("/textures/'+texturePreset+'.svg")');assert.equal(layers[0].style.backgroundRepeat,'repeat-x');}
});
test('hero images expose inline text and honor independent width and overlay settings',t=>{
 fakeDOM(t);const c=newCourse(),b=newBlock('image');b.content.layout='hero';b.content.body='Текст на картинке';b.content.overlayOpacity=62;b.content.overlayColor='#224466';const n=renderBlock(b,c.theme,{editing:true});assert.equal(n.attributes['data-width'],'full');assert.equal(n.style['--block-padding'],'0px');assert.equal(byClass(n,'image-hero-shade')[0].style.opacity,.62);assert.equal(find(n,n=>n.attributes['data-rich-path']==='body')[0].attributes.contenteditable,'true');b.style={widthMode:'fixed',contentWidth:640};assert.equal(renderBlock(b,c.theme).attributes['data-width'],'fixed');assert.equal(renderBlock(b,c.theme).style['--content-width'],'640px');
});

test('divider background can be opaque, translucent or removed independently of its figure color',t=>{fakeDOM(t);const c=newCourse(),b=newBlock('divider');b.content.preset='wave';b.content.color='#aa5588';c.chapters[0].blocks=[b];for(const opacity of [100,40,0]){b.style={surfaceOpacity:opacity,surface:'#224466'};assert.deepEqual(validateCourse(c),[]);const node=renderBlock(b,c.theme);assert.equal(node.style['--block-surface'],surfaceColor('#224466',opacity));assert.equal(b.content.color,'#aa5588');}assert.equal(JSON.parse(JSON.stringify(c)).chapters[0].blocks[0].style.surfaceOpacity,0);const original=c.theme.contentWidth;for(const [style,mode,width]of [[{},'fixed',original+'px'],[{widthMode:'full'},'full','100%'],[{widthMode:'fixed',contentWidth:640},'fixed','640px']]){b.style=style;const node=renderBlock(b,c.theme);assert.equal(node.attributes['data-width'],mode);assert.equal(node.style['--content-width'],width);assert.equal(c.theme.contentWidth,original);assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(c))),[]);}});
