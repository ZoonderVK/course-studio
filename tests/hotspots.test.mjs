import test from 'node:test';import assert from 'node:assert/strict';
import {newCourse,newBlock,validateCourse,mediaUsage,remapCourseMedia,copyCourseDocument,contentTarget,hotspotIcons} from '../public/core.js';
import {hotspotPosition,hotspotFits,hotspotMarkerSize,HOTSPOT_REVEAL_DELAY} from '../public/hotspots.js';
import {createStudySession} from '../public/study.js?v=nested-lists-55';
test('hotspot anchors are image-relative, clamped to its bounds, and collisions are rejected across aspect ratios',()=>{
 const rect={left:100,top:200,width:800,height:400};assert.deepEqual(hotspotPosition(500,400,rect),{x:50,y:50});assert.deepEqual(hotspotPosition(-100,2000,rect),{x:3,y:94});assert.deepEqual(hotspotPosition(300,300,rect),hotspotPosition(180,240,{left:100,top:200,width:320,height:160}));
 const points=[{id:'a',x:30,y:40},{id:'b',x:70,y:60}];assert.equal(hotspotFits(points,{x:31,y:41},.5),false);assert.equal(hotspotFits(points,{x:50,y:50},.5),true);assert.equal(hotspotFits(points,{x:30,y:40},.5,'a'),true);
 const large=hotspotMarkerSize(points,800,400),small=hotspotMarkerSize(points,320,160);assert.ok(small<large);assert.ok(large<=40);const close=[{x:50,y:50},{x:57,y:50}];assert.ok(hotspotMarkerSize(close,320,160)*1.44<=320*.07);assert.equal(HOTSPOT_REVEAL_DELAY,1000);
});
test('hotspot content, annotations and media validate, remap and remain addressable by the inline editor',()=>{
 const c=newCourse(),b=newBlock('hotspots'),id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',next='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';b.required=true;c.assets=[{id,name:'map.svg',mime:'image/svg+xml'}];b.content.src='asset:'+id;c.chapters[0].blocks=[b];assert.deepEqual(validateCourse(c),[]);assert.equal(mediaUsage(c,'asset:'+id).length,1);assert.equal(contentTarget(b.content,'points.0.body').holder,b.content.points[0]);assert.ok(Object.keys(hotspotIcons).length>=9);remapCourseMedia(c,new Map([[id,next]]));c.assets[0].id=next;assert.equal(b.content.src,'asset:'+next);assert.deepEqual(validateCourse(c),[]);
 for(const key of ['x','y']){const original=b.content.points[0][key];b.content.points[0][key]=NaN;assert.ok(validateCourse(c).length);b.content.points[0][key]=original;}
 const study=createStudySession();assert.equal(study.isRequired(b),true);assert.equal(study.status(b).complete,false);study.visit(b,0);assert.equal(study.status(b).complete,false);study.visit(b,1);assert.equal(study.status(b).complete,true);b.content.points[0].body+=' changed';assert.equal(study.status(b).complete,false);
});
test('course copies preserve nested material but have independent identities and asset references',()=>{
 const c=newCourse('Курс'),b=newBlock('hotspots'),id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';c.assets=[{id,name:'a.png',mime:'image/png'}];b.content.src='asset:'+id;b.required=true;c.chapters[0].blocks=[b];const before=structuredClone(c),{course,assetMap}=copyCourseDocument(c);assert.deepEqual(c,before);assert.notEqual(course.id,c.id);assert.notEqual(course.chapters[0].id,c.chapters[0].id);assert.notEqual(course.chapters[0].blocks[0].content.points[0].id,b.content.points[0].id);assert.equal(course.chapters[0].blocks[0].content.src,'asset:'+assetMap.get(id));assert.equal(course.assets.length,1);assert.equal(course.chapters[0].blocks[0].required,true);assert.deepEqual(validateCourse(course),[]);
});
