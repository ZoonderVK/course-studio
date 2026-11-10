import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createServer} from 'node:http';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {unzipSync} from '../public/vendor/fflate.js';
import {validRecordingManifest} from '../public/simulation-recording-model.js';
if(process.platform!=='win32')throw Error('Native capture verification requires an interactive Windows desktop');
const folder=await mkdtemp(join(tmpdir(),'course-recorder-test-')),token=randomBytes(32).toString('hex'),id=randomUUID();let uploaded=false;
const server=createServer(async(req,res)=>{try{
 assert.equal(req.method,'POST');assert.equal(req.url,'/api/recordings/'+id+'/upload');assert.equal(req.headers.authorization,'Bearer '+token);assert.equal(req.headers['content-type'],'application/zip');
 // Only this bounded synthetic test ZIP is buffered; production uploads stream to disk.
 const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;assert.ok(size<1048576);chunks.push(chunk);}
 assert.equal(size,Number(req.headers['content-length']));const zip=unzipSync(Buffer.concat(chunks)),manifest=JSON.parse(new TextDecoder().decode(zip['recording.json']));assert.ok(validRecordingManifest(manifest));assert.equal(manifest.frames.length,2);for(const f of manifest.frames)assert.equal(createHash('sha256').update(zip[f.file]).digest('hex'),f.sha256);
 uploaded=true;res.writeHead(201,{'Content-Type':'application/json'});res.end('{"ok":true}');
}catch(error){res.writeHead(422,{'Content-Type':'application/json'});res.end(JSON.stringify({error:error.message}));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const request=join(folder,'request.json');await writeFile(request,JSON.stringify({version:1,uploadUrl:'http://127.0.0.1:'+server.address().port+'/api/recordings/'+id+'/upload',token,title:'Synthetic native capture test',mode:'practice'}));
 const child=spawn(resolve('public/recorder/course-studio-recorder.exe'),['--self-test',folder,request],{stdio:'inherit'});
 const timer=setTimeout(()=>child.kill(),45000);
 const code=await new Promise((done,reject)=>{child.once('error',reject);child.once('exit',done);}).finally(()=>clearTimeout(timer));
 const result=await readFile(join(folder,'result.txt'),'utf8').catch(()=>'(no result; runner may not have an interactive desktop)');
 if(code!==0||!result.startsWith('PASS:'))throw Error('Windows recorder failed: '+result);
 assert.ok(uploaded,'Native ZIP must reach the authenticated local test server');console.log(result);
}finally{await new Promise(r=>server.close(r));await rm(folder,{recursive:true,force:true});}
