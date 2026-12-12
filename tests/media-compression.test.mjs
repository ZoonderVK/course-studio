import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {deflateSync,crc32} from 'node:zlib';
import {compressionAvailable,compressEntry} from '../src/server/media-compression.js';

function chunk(type,data){
 const result=Buffer.alloc(data.length+12);
 result.writeUInt32BE(data.length);
 result.write(type,4);
 data.copy(result,8);
 result.writeUInt32BE(crc32(result.subarray(4,-4)),result.length-4);
 return result;
}

test('PNG export optimizes static pixels, preserves animated files and cleans temporary copies',async t=>{
 if(!await compressionAvailable())return t.skip('Requires FFmpeg');
 const dir=await mkdtemp(join(tmpdir(),'studio-media-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const header=Buffer.from('00000040000000400802000000','hex');
 const start=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header)]);
 const end=Buffer.concat([chunk('IDAT',deflateSync(Buffer.alloc(64*(1+64*3)),{level:0})),chunk('IEND',Buffer.alloc(0))]);
 const path=join(dir,'source');
 for(const animated of [false,true]){
  const bytes=Buffer.concat([start,animated?chunk('acTL',Buffer.from('0000000200000000','hex')):Buffer.alloc(0),end]);
  await writeFile(path,bytes);
  const progress={saved:0,before:0,done:0,failed:0};
  const asset={mime:'image/png',size:bytes.length};
  for await(const entry of compressEntry({path},asset,'light',dir,progress,new AbortController().signal)){
   const result=await readFile(entry.path);
   if(animated)assert.deepEqual(result,bytes);
   else{
    assert.ok(result.length<bytes.length);
    assert.deepEqual(result.subarray(0,24),bytes.subarray(0,24));
   }
  }
  assert.equal(progress.failed,0);
  assert.equal(progress.done,1);
  assert.deepEqual(await readdir(dir),['source']);
  assert.deepEqual(await readFile(path),bytes);
 }
});
