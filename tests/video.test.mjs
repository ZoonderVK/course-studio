import test from 'node:test';import assert from 'node:assert/strict';
import {videoSource,watchTracker,VIDEO_RATES,fileBadge,videoComplete} from '../public/video-block.js';
import {newCourse,newBlock,validateCourse,courseMediaEntries,remapCourseMedia} from '../public/core.js';
test('supported video links resolve to trusted provider IDs rather than arbitrary embeds',()=>{
 assert.deepEqual(videoSource('https://youtu.be/M7lc1UVf-VE?t=1'),{type:'youtube',id:'M7lc1UVf-VE'});assert.equal(videoSource('https://www.youtube.com/watch?v=M7lc1UVf-VE').type,'youtube');assert.equal(videoSource('https://rutube.ru/video/'+'a'.repeat(32)+'/').type,'rutube');assert.equal(videoSource('https://kinescope.io/abcXYZ').type,'kinescope');assert.equal(videoSource('https://youtube.com.evil.test/movie.mp4').type,'direct');assert.equal(videoSource('javascript:alert(1)').type,'invalid');assert.equal(videoSource('https://youtube.com/watch?v=wrong').type,'invalid');assert.equal(videoSource('/api/public/token/assets/id').type,'direct');assert.deepEqual(VIDEO_RATES,[.5,1,1.1,1.2,1.3,1.4,1.5,2]);
});
test('98 percent completion counts contiguous playback, not seeks, pauses or elapsed wall clock',()=>{
 const t=watchTracker();t.sample(0,100,true,1,1);assert.equal(t.sample(98,100,true,1,1001).complete,false);t.resetPosition(0);t.sample(0,100,true,1,2001);for(let i=1;i<98;i++)assert.equal(t.sample(i,100,true,1,(i+2)*1000).complete,false);assert.equal(t.sample(98,100,false,1,101000).complete,true);
 const paused=watchTracker();paused.sample(0,100,false,1,1);assert.equal(paused.sample(98,100,false,1,100001).complete,false);assert.equal(paused.sample(NaN,0,true).complete,false);
 const fast=watchTracker();fast.sample(0,100,true,2,1);for(let i=1;i<=49;i++)fast.sample(i*2,100,true,2,i*1000+1);assert.equal(fast.sample(100,100,true,2,50001).complete,true);
});
test('video and downloads validate and remap through every course transfer',()=>{const c=newCourse(),video=newBlock('video'),file=newBlock('download'),id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';c.assets=[{id,name:'video.mp4',mime:'video/mp4'},{id:other,name:'План.xlsx',mime:'application/octet-stream'}];video.content.src='asset:'+id;video.required=true;file.content.src='asset:'+other;file.content.filename='План.xlsx';c.chapters[0].blocks=[video,file];assert.deepEqual(validateCourse(c),[]);assert.equal(courseMediaEntries(c).filter(x=>x.holder[x.key].startsWith('asset:')).length,2);remapCourseMedia(c,new Map([[id,other],[other,id]]));assert.equal(video.content.src,'asset:'+other);assert.equal(fileBadge('План.xlsx'),'X');assert.equal(fileBadge('custom.weird'),'Файл · WEIRD');video.content.lockSeek='yes';assert.ok(validateCourse(c).length);});

test('free seeking completes at 98 percent while locked viewing requires contiguous progress',()=>{assert.equal(videoComplete({lockSeek:false,time:98,duration:100,contiguous:false}),true);assert.equal(videoComplete({lockSeek:false,time:97.99,duration:100,contiguous:false}),false);assert.equal(videoComplete({lockSeek:true,time:100,duration:100,contiguous:false}),false);assert.equal(videoComplete({lockSeek:true,time:98,duration:100,contiguous:true}),true);assert.equal(videoComplete({lockSeek:false,time:99,duration:Infinity,contiguous:false}),false);const c=newCourse(),f=newBlock('download');f.required=true;c.chapters[0].blocks=[f];assert.deepEqual(validateCourse(c),[]);});

test('portrait video backdrop reuses the decoder, respects reduced motion and stops on cleanup',async t=>{
 const {videoBackdrop}=await import('../public/video-block.js');
 const motion=new EventTarget();
 motion.matches=false;
 const video=new EventTarget(),drawn=[],pending=new Map();
 let id=0,attached=false,portrait=false;
 Object.assign(video,{videoWidth:360,videoHeight:640,readyState:2,paused:false,
  requestVideoFrameCallback:fn=>{pending.set(++id,fn);return id;},
  cancelVideoFrameCallback:key=>pending.delete(key)});
 const canvas={setAttribute(){},getContext:()=>({drawImage:source=>drawn.push(source)}),remove(){attached=false;}};
 const stage={classList:{toggle:(name,value)=>{portrait=value;}},prepend:node=>{assert.equal(node,canvas);attached=true;}};
 const globals={window:{matchMedia:()=>motion},document:{createElement:tag=>{assert.equal(tag,'canvas');return canvas;}}};
 for(const [name,value] of Object.entries(globals)){
  const previous=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{value,configurable:true});
  t.after(()=>previous?Object.defineProperty(globalThis,name,previous):delete globalThis[name]);
 }
 const detach=videoBackdrop(video,stage);
 video.dispatchEvent(new Event('loadedmetadata'));
 assert.ok(portrait&&attached);
 assert.equal(canvas.width/canvas.height,9/16);
 assert.deepEqual(drawn,[video]);
 assert.equal(pending.size,1);
 motion.matches=true;
 motion.dispatchEvent(new Event('change'));
 assert.equal(pending.size,0);
 video.videoWidth=1280;
 video.videoHeight=720;
 video.dispatchEvent(new Event('resize'));
 assert.equal(portrait,false);
 assert.equal(attached,false);
 video.videoWidth=405;
 motion.matches=false;
 motion.dispatchEvent(new Event('change'));
 assert.equal(pending.size,1);
 detach();
 video.dispatchEvent(new Event('playing'));
 motion.dispatchEvent(new Event('change'));
 assert.equal(pending.size,0);
 assert.equal(attached,false);
});
