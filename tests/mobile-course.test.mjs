import test from 'node:test';
import assert from 'node:assert/strict';
import {syncCourseViewport} from '../public/course-viewport.js';
import {newCourse,coverImageFits,validateCourse,copyCourseDocument} from '../public/core.js';
import {validateCourse as validateServer} from '../public/core.js';
test('cover fitting remains optional for old sources and roundtrips through validators and independent copies',()=>{
 const c=newCourse();c.cover={src:'https://example.org/cover.png',alt:'Обложка',layout:'below'};
 assert.deepEqual(validateCourse(c),[]);assert.deepEqual(validateServer(c),[]);
 for(const imageFit of Object.keys(coverImageFits)){c.cover.imageFit=imageFit;assert.deepEqual(validateCourse(c),[]);assert.deepEqual(validateServer(c),[]);assert.equal(copyCourseDocument(c).course.cover.imageFit,imageFit);}
 for(const value of ['crop',null,{},'constructor']){c.cover.imageFit=value;assert.ok(validateCourse(c).some(e=>e.path==='cover'));assert.ok(validateServer(c).length);}
});
test('learner viewport follows keyboard dismissal, toolbar and orientation changes and releases its listeners',()=>{
 const view=new EventTarget(),viewport=new EventTarget(),doc=new EventTarget(),tokens=new Map();doc.defaultView=view;view.visualViewport=viewport;view.innerHeight=800;viewport.height=720;let next=0,frames=new Map();view.requestAnimationFrame=fn=>{const id=++next;frames.set(id,fn);return id;};view.cancelAnimationFrame=id=>frames.delete(id);
 const flush=()=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());};
 const stop=syncCourseViewport({ownerDocument:doc,style:{setProperty:(k,v)=>tokens.set(k,v)}});
 assert.equal(tokens.get('--course-viewport-height'),'720px');viewport.height=380;viewport.dispatchEvent(new Event('resize'));flush();assert.equal(tokens.get('--course-viewport-height'),'380px');
 viewport.height=760;viewport.dispatchEvent(new Event('resize'));viewport.dispatchEvent(new Event('scroll'));assert.equal(frames.size,1);flush();assert.equal(tokens.get('--course-viewport-height'),'760px');
 viewport.height=420;view.dispatchEvent(new Event('orientationchange'));flush();assert.equal(tokens.get('--course-viewport-height'),'420px');viewport.height=0;view.innerHeight=740;view.dispatchEvent(new Event('pageshow'));flush();assert.equal(tokens.get('--course-viewport-height'),'740px');
 viewport.scale=2;viewport.height=370;viewport.dispatchEvent(new Event('resize'));flush();assert.equal(tokens.get('--course-viewport-height'),'740px');
 viewport.height=300;viewport.dispatchEvent(new Event('resize'));stop();flush();assert.equal(tokens.get('--course-viewport-height'),'740px');viewport.dispatchEvent(new Event('resize'));assert.equal(frames.size,0);
});
