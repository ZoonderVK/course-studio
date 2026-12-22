import test from 'node:test';
import assert from 'node:assert/strict';
import {newCourse,newBlock,newListItem,validateCourse,contentTarget,mediaUsage,remapCourseMedia,replaceMedia,removeCourseAsset,applyListItemStyle,listColumnCount,dividerPresets,animatedDividerPresets,listIcons} from '../public/core.js';
import {renderBlock,renderDivider} from '../public/renderer.js';
import {createHistory} from '../public/history.js';
const asset='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const rich=[{runs:[{text:'Важная мысль',marks:{bold:true,color:'#123456'}}]}];
const variants=['text-two','text-three','list','image','divider'];
test('new blocks survive a JSON source round trip, including rich text, individual styles and all divider presets',()=>{
 const c=newCourse();for(const type of variants)c.chapters[0].blocks.push(newBlock(type));
 const [two,three,list,image,divider]=c.chapters[0].blocks;
 two.content.columns[0].rich={body:rich};three.content.columns[2].rich={heading:rich};
 list.content.items[0].rich={body:rich};list.content.itemStyle={surface:'#eeddcc',borderWidth:1};list.content.items[0].style={radius:22,shadow:'bold'};
 Object.assign(image.content,{layout:'right',body:'Объяснение рядом',rich:{body:rich},imageWidth:35});
 for(const preset of Object.keys(dividerPresets)){divider.content.preset=preset;assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(c))),[]);}
 const copy=JSON.parse(JSON.stringify(c));assert.deepEqual(copy,c);assert.ok(Object.keys(dividerPresets).length>=10);assert.ok(Object.keys(listIcons).length>=6);
 const h=createHistory();h.reset(c);list.content.items.push(newListItem());h.commit(c);assert.equal(h.undo().chapters[0].blocks[2].content.items.length,2);assert.equal(h.redo().chapters[0].blocks[2].content.items.length,3);
});
test('inline targets address every column and list item and reject arbitrary object paths',()=>{
 const col=newBlock('text-three').content,list=newBlock('list').content;
 assert.equal(contentTarget(col,'columns.2.body').holder,col.columns[2]);assert.equal(contentTarget(list,'items.1.heading').holder,list.items[1]);
 for(const path of ['columns.__proto__.body','__proto__.body','columns.3.body','items.0.style','columns.0.rich'])assert.equal(contentTarget(col,path),null);
});
test('list card columns cap at four, and applying a single item style updates current and future items',()=>{
 assert.deepEqual([1,2,3,4,5,6,20].map(count=>listColumnCount(count)),[1,2,3,4,4,4,4]);
 const c=newBlock('list').content;c.itemStyle={borderWidth:1};c.items[0].style={surface:'#ffccdd',radius:20};c.items[1].style={surface:'#ffffff'};
 assert.equal(applyListItemStyle(c,0),true);assert.deepEqual(c.itemStyle,{borderWidth:1,surface:'#ffccdd',radius:20});assert.deepEqual(c.items.map(i=>i.style),[{},{}]);c.items.push(newListItem());assert.deepEqual(c.items.at(-1).style,{});assert.equal(applyListItemStyle(c,99),false);
});
test('custom list icons participate in deduplication, media replacement, cleanup protection and importer remapping',()=>{
 const c=newCourse(),list=newBlock('list'),image=newBlock('image');c.chapters[0].blocks=[list,image];c.assets=[{id:asset,name:'icon.png',mime:'image/png'}];list.content.customIcon='asset:'+asset;list.content.items[0].customIcon='asset:'+asset;image.content.src='asset:'+asset;
 assert.equal(mediaUsage(c,'asset:'+asset).length,3);assert.deepEqual(validateCourse(c),[]);const copy=structuredClone(c);remapCourseMedia(copy,new Map([[asset,other]]));copy.assets[0].id=other;assert.deepEqual(validateCourse(copy),[]);assert.equal(mediaUsage(copy,'asset:'+other).length,3);
 assert.equal(replaceMedia(c,'asset:'+asset,'https://example.org/icon.png'),3);assert.equal(mediaUsage(c,'asset:'+asset).length,0);removeCourseAsset(copy,other);assert.equal(copy.assets.length,0);assert.deepEqual(validateCourse(copy),[]);
});
test('new block validators reject malformed content, unsafe URLs, invalid ranges and unknown styles without throwing',()=>{
 for(const type of variants)for(const value of [null,{},[],{items:[null]}]){const c=newCourse(),b=newBlock(type);b.content=value;c.chapters[0].blocks=[b];assert.doesNotThrow(()=>validateCourse(c));assert.ok(validateCourse(c).length);}
 const bad=[['text-two',c=>c.columns.pop()],['text-three',c=>c.columns[0].body=42],['list',c=>c.items[1].id=c.items[0].id],['list',c=>c.items=[]],['list',c=>c.customIcon='javascript:alert(1)'],['list',c=>c.items[0].style.surface='url(bad)'],['list',c=>c.items[0].customIcon='asset:'+asset],['divider',c=>c.preset='unknown'],['divider',c=>c.thickness=100],['divider',c=>c.motionDuration=0],['divider',c=>c.motionDuration=41],['divider',c=>c.motionDuration='16'],['image',c=>c.layout='unknown'],['image',c=>c.imageWidth=0]];
 for(const [type,mutate]of bad){const c=newCourse(),b=newBlock(type);mutate(b.content);c.chapters[0].blocks=[b];assert.ok(validateCourse(c).length,type);}
 const c=newCourse(),image=newBlock('image');image.content={src:'',alt:'',caption:''};c.chapters[0].blocks=[image];assert.deepEqual(validateCourse(c),[],'legacy images still valid');
});
// Structural renderer checks use a small DOM, with no screenshot claims.
class N{
 constructor(tag='',text=''){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.dataset={};this._text=text;this.listeners={};this.style={setProperty(k,v){this[k]=v;}};}
 get classList(){return {add:c=>this.className+=' '+c};}
 setAttribute(k,v){this.attributes[k]=String(v);}set className(v){this.attributes.class=v;}get className(){return this.attributes.class||'';}
 append(...children){this.children.push(...children);for(const child of children)child.parentElement=this;}prepend(...children){this.children.unshift(...children);for(const child of children)child.parentElement=this;}replaceChildren(...children){this.children=children;}addEventListener(name,fn){(this.listeners[name]||=[]).push(fn);}click(){for(const fn of this.listeners.click||[])fn({});}querySelectorAll(selector){return find(this,n=>n!==this&&selector.startsWith('.')&&n.className.split(' ').includes(selector.slice(1)));}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}set textContent(v){this._text=String(v);this.children=[];}
}
function setup(t){const old={Node:globalThis.Node,document:globalThis.document};globalThis.Node=N;globalThis.document={createElement:t=>new N(t),createElementNS:(_,t)=>new N(t),createTextNode:t=>new N('',String(t))};t.after(()=>Object.assign(globalThis,old));}
const find=(node,p)=>[node,...node.children.flatMap(n=>find(n,()=>true))].filter(p);
const cls=(node,c)=>find(node,n=>n.className.split(' ').includes(c));
test('learner and author renderers expose editable column/list paths, semantic numbering, inherited and independent styles',t=>{
 setup(t);const course=newCourse();for(const type of ['text-two','text-three']){const b=newBlock(type),node=renderBlock(b,course.theme,{editing:true});assert.equal(cls(node,'text-column').length,b.content.columns.length);assert.equal(cls(node,'columns-content')[0].style['--text-columns'],b.content.columns.map(()=> 'minmax(0,1fr)').join(' '));assert.equal(find(node,n=>n.attributes['data-rich-path']==='columns.0.body')[0].attributes.contenteditable,'true');}
 const b=newBlock('list');b.content.mode='numbered';b.content.layout='cards';b.content.items.push(...Array.from({length:3},newListItem));b.content.itemStyle={surface:'#ffeecc',borderWidth:2};b.content.items[1].style={surface:'#ccddff',radius:30};
 const node=renderBlock(b,course.theme,{editing:true}),list=cls(node,'course-list')[0],items=cls(node,'course-list-item');assert.equal(list.tagName,'OL');assert.equal(list.style['--list-columns'],'4');assert.equal(items[0].style['--surface'],'#ffeecc');assert.equal(items[1].style['--surface'],'#ccddff');assert.equal(items[1].style['--radius'],'30px');assert.equal(cls(node,'list-marker')[4].textContent,'05');assert.equal(find(node,n=>n.attributes['data-rich-path']==='items.1.body')[0].attributes.contenteditable,'true');
});
test('image-with-text wraps an existing lightbox image renderer and all divider previews render a named separator',t=>{
 setup(t);const course=newCourse(),b=newBlock('image');b.content.layout='left';b.content.imageWidth=40;b.content.body='Текст обтекает изображение';const node=renderBlock(b,course.theme,{editing:true}),wrap=cls(node,'image-text')[0];assert.ok(wrap);assert.equal(wrap.children[0].tagName,'FIGURE');assert.equal(wrap.style['--image-width'],'40%');assert.equal(find(node,n=>n.attributes['data-rich-path']==='body')[0].attributes.contenteditable,'true');
 for(const preset of Object.keys(dividerPresets)){const c=newBlock('divider').content;c.preset=preset;c.color='#12aa34';const separator=renderDivider(c);assert.equal(separator.style['--divider-color'],'#12aa34');assert.equal(separator.style['--divider-thickness'],'2px');assert.equal(separator.attributes.role,'separator');assert.ok(separator.className.includes('divider-'+preset));if(Object.hasOwn(animatedDividerPresets,preset)){assert.equal(separator.style['--divider-duration'],'16s');assert.ok(separator.className.includes('is-animated'));assert.equal(find(separator,n=>['IMG','VIDEO','CANVAS','IFRAME','SVG'].includes(n.tagName)).length,0);}}
});

test('canvas list controls add, duplicate and remove contents, while learner output has no author controls',t=>{
 setup(t);const course=newCourse(),b=newBlock('list');b.content.items[0].body='Оригинал';b.content.items[0].style={radius:20};let changes=0;
 const draw=editing=>renderBlock(b,course.theme,{editing,onListEdit:()=>changes++});
 let node=draw(true);assert.equal(cls(node,'canvas-list-drag').length,2);
 find(node,n=>n.attributes['aria-label']==='Копировать пункт списка')[0].click();assert.equal(b.content.items.length,3);assert.equal(b.content.items[1].body,'Оригинал');assert.notEqual(b.content.items[1].id,b.content.items[0].id);assert.deepEqual(b.content.items[1].style,{radius:20});
 node=draw(true);find(node,n=>n.attributes['aria-label']==='Добавить пункт списка')[0].click();assert.equal(b.content.items.length,4);
 node=draw(true);find(node,n=>n.attributes['aria-label']==='Удалить пункт списка')[1].click();assert.equal(b.content.items.length,3);assert.equal(changes,3);
 assert.equal(cls(draw(false),'list-item-tools').length,0);assert.equal(cls(draw(false),'canvas-list-drag').length,0);
});
test('image width accepts the whole 1–100 percent range, including 20 and 80, and persists through JSON',()=>{
 const c=newCourse(),b=newBlock('image');c.chapters[0].blocks=[b];b.content.layout='left';for(const width of [1,20,45,80,100]){b.content.imageWidth=width;assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(c))),[]);}
 for(const width of [0,101,NaN,45.5,'80']){b.content.imageWidth=width;assert.ok(validateCourse(c).length);}
});

test('divider follows the theme until a manual color is chosen, including legacy purple',t=>{
 setup(t);
 const course=newCourse(),block=newBlock('divider',course),c=block.content;
 course.chapters[0].blocks.push(block);
 const color=()=>cls(renderBlock(block,course.theme),'divider-display')[0].style['--divider-color'];
 course.theme.accent='#123456';assert.equal(color(),'#123456');
 c.color='#abcdef';assert.equal(color(),'#abcdef');
 c.useThemeColor=true;course.theme.accent='#654321';assert.equal(color(),'#654321');
 c.useThemeColor=false;c.color='#7560d3';assert.equal(color(),'#7560d3');
 c.preset='flow-wave';
 const wave=cls(renderDivider(c),'divider-wave-track');
 assert.equal(wave.length,1);assert.match(wave[0].style['--wave-mask'],/data:image\/svg/);
 assert.deepEqual(validateCourse(course),[]);
 c.useThemeColor='no';assert.ok(validateCourse(course).length);
});
