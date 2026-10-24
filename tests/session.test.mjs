import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionTransport} from '../public/session.js';
test('browser transport restores session after reload and clears it on logout',async()=>{
 const memory=new Map();const storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 let request;const fetcher=async(url,options)=>{request={url,options};return new Response('{}');};
 const client=createSessionTransport(storage,fetcher),token='a'.repeat(64);client.setToken(token);
 const reloaded=createSessionTransport(storage,fetcher);await reloaded.fetch('/api/assets/id',{headers:{'X-CSRF-Token':'csrf'}});
 assert.equal(request.options.headers.get('X-Course-Session'),token);assert.equal(request.options.headers.get('X-CSRF-Token'),'csrf');assert.equal(request.options.cache,'no-store');assert.equal(request.url.includes(token),false);
 reloaded.setToken(null);await reloaded.fetch('/api/session');assert.equal(request.options.headers.has('X-Course-Session'),false);assert.equal(memory.size,0);
});
test('blocked browser storage still permits login in this tab',async()=>{
 const storage={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');},removeItem(){throw Error('blocked');}};
 let header;const client=createSessionTransport(storage,async(_,options)=>{header=options.headers.get('X-Course-Session');return new Response('{}');});
 client.setToken('b'.repeat(64));await client.fetch('/api/courses');assert.equal(header,'b'.repeat(64));client.setToken(null);await client.fetch('/api/session');assert.equal(header,null);
});
