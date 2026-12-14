import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {newBlock} from '../public/core.js';
import {strFromU8,strToU8,unzipSync,zipSync} from '../public/vendor/fflate.js';
import {createApp} from './helpers/mysql.mjs';
import {loadConfig} from '../src/server/config.js';

test('downloaded Codex and Claude Code plugin contains the standalone skill, which validates importable course files',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'course-skill-'));
 const setupToken='skill-test-setup-token-minimum';
 let app;
 try{
  app=await createApp({config:loadConfig({DB_ENGINE:'sqlite',DB_FILE:join(folder,'data/studio.sqlite'),TEMP_DIR:join(folder,'staging')}),setupToken,secure:false});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+app.server.address().port;
  const download=await fetch(origin+'/course-studio-course-skill.zip');
  assert.equal(download.status,200);
  assert.equal(download.headers.get('content-type'),'application/zip');
  const files=unzipSync(new Uint8Array(await download.arrayBuffer()));
  const pluginDownload=await fetch(origin+'/course-studio-codex-plugin.zip');
  assert.equal(pluginDownload.status,200);
  assert.equal(pluginDownload.headers.get('content-type'),'application/zip');
  const plugin=unzipSync(new Uint8Array(await pluginDownload.arrayBuffer()));
  const manifest=JSON.parse(strFromU8(plugin['.codex-plugin/plugin.json']));
  assert.equal(manifest.name,'course-studio-course');
  assert.equal(manifest.author.name,'Course Studio');
  assert.equal(manifest.version,JSON.parse(await readFile(new URL('../package.json',import.meta.url))).version);
  assert.equal(manifest.skills,'./skills/');
  assert.equal(manifest.interface.displayName,'Course Studio');
  const claudeManifest=JSON.parse(strFromU8(plugin['.claude-plugin/plugin.json']));
  assert.deepEqual(claudeManifest,{
   name:manifest.name,
   version:manifest.version,
   description:manifest.description,
   author:manifest.author
  });
  for(const field of ['logo','composerIcon']){
   assert.equal(manifest.interface[field],'./assets/logo.png');
   const icon=Buffer.from(plugin[manifest.interface[field].slice(2)]);
   assert.equal(icon.toString('ascii',1,4),'PNG');
   assert.equal(icon.readUInt32BE(16),128);
   assert.equal(icon.readUInt32BE(20),128);
  }
  assert.deepEqual(Object.keys(plugin).sort(),[
   '.claude-plugin/plugin.json','.codex-plugin/plugin.json','assets/logo.png',
   ...Object.keys(files).map(name=>'skills/'+name)
  ].sort());
  assert.ok(Object.keys(files).every(name=>name.startsWith('course-studio-course/')));
  for(const [name,contents] of Object.entries(files))assert.deepEqual(plugin['skills/'+name],contents);
  const entry=name=>files['course-studio-course/'+name];
  assert.match(strFromU8(entry('SKILL.md')),/^---\nname: course-studio-course\n/);
  assert.deepEqual(Buffer.from(entry('references/course-studio-ai-guide.json')),await readFile(new URL('../public/course-studio-ai-guide.json',import.meta.url)));
  await writeFile(join(folder,'check-course.mjs'),entry('scripts/check-course.mjs'));
  const check=name=>execFileSync(process.execPath,['check-course.mjs',name],{cwd:folder,encoding:'utf8'});
  await writeFile(join(folder,'course.json'),entry('examples/course.json'));
  assert.ok(check('course.json'));
  await writeFile(join(folder,'trainer.json'),entry('examples/trainer.json'));
  const trainerCheck=name=>spawnSync(process.execPath,['check-course.mjs','--trainer',name],{cwd:folder,encoding:'utf8'});
  const valid=trainerCheck('trainer.json');
  assert.equal(valid.status,0,valid.stderr);
  assert.equal(trainerCheck('course.json').status,1);
  const broken=JSON.parse(strFromU8(entry('examples/trainer.json')));
  broken.assets[0].stock='missing';
  await writeFile(join(folder,'broken.json'),JSON.stringify(broken));
  assert.match(trainerCheck('broken.json').stderr,/assets.0/);

  const source=JSON.parse(strFromU8(entry('examples/course.json')));
  assert.deepEqual(source.course.variables,[{name:'MaxSteps',type:'number',value:3}]);
  const id=crypto.randomUUID(),image=newBlock('image');
  image.content.src='asset:'+id;
  image.content.alt='Тестовое изображение';
  source.course.chapters[0].blocks.push(image);
  source.course.assets.push({id,name:'pixel.png',mime:'image/png'});
  source.assets.push({id,path:'media/pixel.png'});
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL5sAAAAASUVORK5CYII=','base64');
  const json=strToU8(JSON.stringify(source));
  const zip=zipSync({'course.json':json,'media/pixel.png':png});
  await writeFile(join(folder,'course.zip'),zip);
  assert.ok(check('course.zip'));
  await writeFile(join(folder,'missing.zip'),zipSync({'course.json':json}));
  const missing=spawnSync(process.execPath,['check-course.mjs','missing.zip'],{cwd:folder,encoding:'utf8'});
  assert.equal(missing.status,1);
  assert.match(missing.stderr,/media\/pixel\.png/);

  const setup=await fetch(origin+'/api/setup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({name:'Skill Test',email:'skill@example.org',password:'long-skill-test-password',setupToken})});
  assert.equal(setup.status,201);
  const {csrf}=await setup.json();
  const cookie=setup.headers.get('set-cookie').split(';')[0];
  for(const [type,body,count] of [['application/json',entry('examples/course.json'),0],['application/zip',zip,1]]){
   const response=await fetch(origin+'/api/source-import',{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':type,'X-CSRF-Token':csrf},body});
   const result=await response.json();
   assert.equal(response.status,201,JSON.stringify(result));
   assert.equal(result.course.assets.length,count);
   if(count){
    const imported=await fetch(origin+'/api/assets/'+result.course.assets[0].id,{headers:{Cookie:cookie}});
    assert.deepEqual(Buffer.from(await imported.arrayBuffer()),png);
   }
  }
 }finally{
  if(app?.server.listening)await new Promise(resolve=>app.server.close(resolve));
  await rm(folder,{recursive:true,force:true});
 }
});
