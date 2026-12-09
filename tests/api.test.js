import {newQuestion} from '../public/assessment-model.js';
import {verifySourceBackups,verifyCourseTags,verifyDeliveryExports,verifySingleSlot,verifyChapterTransfers,verifyEntryTests,verifySteps,verifyCourseOptions,verifyFinalTests,verifyExercises,verifyCheckTests,verifyTables,verifyVideoFiles,verifyMediaLibrary,verifyThemePresets,verifySharingExportsCleanup,verifyContentBlocks,verifyPhotoBlocks,verifyFlipCards,verifyArchiveAndDesign,verifySvgImages,verifyTypography,verifyHotspotsAndCopies} from './media-contract.js';
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from './helpers/mysql.mjs';
import {newCourse,newBlock,duplicateChapter} from '../src/domain/course.js';
const dir=mkdtempSync(join(tmpdir(),'course-studio-')),setupToken='test-setup-token-with-enough-entropy';
let app,origin,admin={},author={},viewer={},outsider={},courseId,document,rev;
async function launch(){app=await createApp({dbFile:join(dir,'db.sqlite'),setupToken,secure:false});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+app.server.address().port;}
async function request(path,{method='GET',body,session=admin,headers={},raw}={}){
 const r=await fetch(origin+'/api'+path,{method,headers:{Origin:origin,...(session.cookie?{Cookie:session.cookie}:{}),...(session.csrf?{'X-CSRF-Token':session.csrf}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:raw??(body!==undefined?JSON.stringify(body):undefined)});
 const cookie=r.headers.get('set-cookie');if(cookie)session.cookie=cookie.split(';')[0];
 const data=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());if(data.csrf)session.csrf=data.csrf;return {status:r.status,data,headers:r.headers};
}
before(launch);after(async()=>{await new Promise(r=>app.server.close(r));rmSync(dir,{recursive:true,force:true});});
test('end-to-end authoring infrastructure',async t=>{
 await t.test('first setup requires a secret; password is never returned',async()=>{
  assert.equal((await request('/courses')).status,401);
  assert.equal((await request('/setup',{method:'POST',body:{setupToken:'wrong'}})).status,403);
  const r=await request('/setup',{method:'POST',body:{setupToken,name:'Admin',email:'admin@example.org',password:'long-secret-password'}});assert.equal(r.status,201);assert.equal(r.data.user.role,'admin');assert.ok(!JSON.stringify(r.data).includes('long-secret'));
  assert.match(r.headers.get('set-cookie'),/HttpOnly/);assert.match(r.headers.get('set-cookie'),/SameSite=Lax/);
  assert.equal((await request('/setup',{method:'POST',body:{}})).status,409);
 });
 await t.test('same-origin checks, CSRF and malformed requests',async()=>{
  assert.equal((await request('/courses',{method:'POST',body:{},headers:{Origin:'https://evil.example'}})).status,403);
  assert.equal((await request('/courses',{method:'POST',body:{},headers:{'X-CSRF-Token':'wrong'}})).status,403);
  assert.equal((await request('/courses',{method:'POST',raw:'null',headers:{'Content-Type':'application/json'}})).status,400);
  assert.equal((await request('/courses',{method:'POST',body:{course:{schemaVersion:99}}})).status,422);
 });
 await t.test('create users, login and course',async()=>{
  for(const [name,email,session]of [['Author','author@example.org',author],['Viewer','viewer@example.org',viewer],['Outsider','outsider@example.org',outsider]]){
   assert.equal((await request('/users',{method:'POST',body:{name,email,password:'long-secret-password',role:'author'}})).status,201);
   assert.equal((await request('/login',{method:'POST',body:{email,password:'long-secret-password'},session})).status,200);
  }
  assert.equal((await request('/users',{session:author})).status,403);
  const r=await request('/courses',{method:'POST',body:{course:newCourse('Тестовый курс')}});assert.equal(r.status,201);courseId=r.data.course.id;document=r.data.course;rev=r.data.revision;
  assert.equal((await request('/courses/'+courseId,{session:outsider})).status,404);assert.equal((await request('/courses',{session:outsider})).data.length,0);
 });
 await t.test('course roles enforce viewer/editor distinction and resource isolation',async()=>{
  for(const [email,role]of [['author@example.org','editor'],['viewer@example.org','viewer']])assert.equal((await request('/courses/'+courseId+'/members',{method:'POST',body:{email,role}})).status,200);
  assert.equal((await request('/courses/'+courseId,{session:author})).data.canEdit,true);
  assert.equal((await request('/courses/'+courseId,{session:viewer})).data.canEdit,false);
  assert.equal((await request('/courses/'+courseId,{method:'PUT',session:viewer,body:{course:document,revision:rev}})).status,403);
  assert.equal((await request('/courses/'+courseId+'/members',{session:author})).status,403);
 });
 await t.test('two authors cannot overwrite each other silently',async()=>{
  const stale=structuredClone(document);document.chapters[0].blocks=[newBlock('text'),newBlock('code')];
  const saved=await request('/courses/'+courseId,{method:'PUT',session:author,body:{course:document,revision:rev}});assert.equal(saved.status,200);rev=saved.data.revision;
  const conflict=await request('/courses/'+courseId,{method:'PUT',body:{course:stale,revision:1}});assert.equal(conflict.status,409);
  assert.equal((await request('/courses/'+courseId)).data.course.chapters[0].blocks.length,2);
 });
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aLLsAAAAASUVORK5CYII=','base64');let asset;
 await t.test('image upload verifies bytes and checks ownership on reads',async()=>{
  assert.equal((await request('/courses/'+courseId+'/assets',{method:'POST',raw:Buffer.from('<script>bad</script>'),headers:{'Content-Type':'image/png'}})).status,415);
  const r=await request('/courses/'+courseId+'/assets',{method:'POST',raw:png,headers:{'Content-Type':'image/png','X-File-Name':'test.png'}});assert.equal(r.status,201);asset=r.data;
  assert.equal((await request('/assets/'+asset.id,{session:outsider})).status,404);assert.deepEqual((await request('/assets/'+asset.id,{session:viewer})).data,png);
  const image=newBlock('image');image.content.src='asset:'+asset.id;document.assets.push(asset);document.chapters[0].blocks.push(image);
  const saved=await request('/courses/'+courseId,{method:'PUT',body:{course:document,revision:rev}});assert.equal(saved.status,200);rev=saved.data.revision;
 });
 await t.test('native JSON roundtrip carries styles, executable code and image bytes',async()=>{
  const out=await request('/courses/'+courseId+'/export');assert.equal(out.status,200);assert.equal(out.data.assets[0].base64,png.toString('base64'));assert.ok(out.data.course.chapters[0].blocks[1].content.js.includes('onclick'));
  const rich=[{runs:[{text:'Форматирование',marks:{bold:true,underline:true,color:'#112233'}}]}];out.data.course.chapters[0].blocks[0].content.rich={body:rich};out.data.course.chapters[0].blocks[0].content.body='Форматирование';
  out.data.course.cover={src:'asset:'+asset.id,alt:'Обложка',layout:'left'};
  const acc=newBlock('accordion');acc.required=true;acc.content.items[0].parts=[{kind:'image',src:'asset:'+asset.id,alt:'Фото',caption:'',layout:'right',body:'Пояснение'},{kind:'list',body:'Один\nДва',ordered:false}];acc.content.arrowStyle='custom';acc.content.customArrow='asset:'+asset.id;acc.content.customArrowOpen='asset:'+asset.id;out.data.course.chapters[0].blocks.push(acc);
  const imported=await request('/courses',{method:'POST',session:author,body:{course:out.data.course,assets:out.data.assets}});assert.equal(imported.status,201);assert.notEqual(imported.data.course.id,courseId);assert.notEqual(imported.data.course.assets[0].id,asset.id);
  assert.deepEqual(imported.data.course.chapters[0].blocks[0].content.rich.body,rich);assert.equal(imported.data.course.chapters[0].blocks.at(-1).content.customArrow,'asset:'+imported.data.course.assets[0].id);
  assert.equal(imported.data.course.cover.src,'asset:'+imported.data.course.assets[0].id);assert.equal(imported.data.course.chapters[0].blocks.at(-1).required,true);assert.equal(imported.data.course.chapters[0].blocks.at(-1).content.items[0].parts[0].src,'asset:'+imported.data.course.assets[0].id);
  const roundtrip=await request('/courses/'+imported.data.course.id+'/export',{session:author});assert.equal(roundtrip.data.assets[0].base64,out.data.assets[0].base64);
  assert.equal(roundtrip.data.course.chapters[0].blocks[1].content.js,out.data.course.chapters[0].blocks[1].content.js);
  assert.equal((await request('/courses',{method:'POST',body:{course:out.data.course,assets:[]}})).status,422);
 });
 await t.test('named theme presets persist and remain private to their owner',()=>verifyThemePresets({request:request,newCourse,viewer}));
 await t.test('downloaded source reimports and public shares remain read-only; cleanup retains used files',()=>verifySharingExportsCleanup({request:request,newCourse,newBlock,viewer}));
 await t.test('library document previews keep course permissions and restrict inline types',async()=>{
  async function material(name,raw){
   const uploaded=await request('/courses/'+courseId+'/assets',{method:'POST',raw:Buffer.from(raw),headers:{'Content-Type':'application/octet-stream','X-File-Name':encodeURIComponent(name)}});
   assert.equal(uploaded.status,201);
   return '/assets/'+uploaded.data.id;
  }
  const pdf=await material('Памятка.pdf','%PDF-1.7\n'),text=await material('Заметка.txt','Учебная заметка'),file=await material('Документ.docx','Office fixture');
  for(const [path,type]of [[pdf,'application/pdf'],[text,'text/plain; charset=utf-8']]){
   const preview=await request(path+'?preview=1',{session:viewer});
   assert.equal(preview.status,200);assert.equal(preview.headers.get('content-type'),type);
   assert.equal(preview.headers.get('content-disposition'),null);
   assert.equal((await request(path+'?preview=1',{session:outsider})).status,404);
   assert.match((await request(path,{session:viewer})).headers.get('content-disposition'),/^attachment/);
  }
  assert.match((await request(file+'?preview=1',{session:viewer})).headers.get('content-disposition'),/^attachment/);
 });
 await t.test('design assets roundtrip and seven-day archive hides, protects and restores courses',()=>verifyArchiveAndDesign({request:request,newCourse,newBlock,viewer}));
 await t.test('flip cards save both composite sides, remap shared images and render in public viewing',()=>verifyFlipCards({request:request,newCourse,newBlock}));
 await t.test('photo rows, 20-slide required carousel and card choices survive source import and sharing',()=>verifyPhotoBlocks({request:request,newCourse,newBlock}));
 await t.test('flexible content persists, remaps custom icons and remains available in public viewing',()=>verifyContentBlocks({request:request,newCourse,newBlock}));
 await t.test('chapter transfers copy owned media, detach external links and preserve destination style with permissions and revisions',()=>verifyChapterTransfers({request:request,newCourse,newBlock,viewer}));
 await t.test('single longreads persist empty or one chapter/test, reject overflow and never convert on copying',()=>verifySingleSlot({request:request,newCourse,newBlock}));
 await t.test('course tags persist, survive native copies and enforce access and revision isolation',()=>verifyCourseTags({request:request,newCourse}));
 await t.test('SCORM/HTML packages include owned resources, preserve settings and protect revisioned download capabilities',()=>verifyDeliveryExports({request:request,newCourse,newBlock}));
 await t.test('media library deduplication, rename, deletion and concurrency preserve resource isolation',()=>verifyMediaLibrary({request,newCourse,newBlock,viewer}));
 await t.test('history restore creates a new revision and keeps previous history',async()=>{
  const history=await request('/courses/'+courseId+'/history');assert.deepEqual(history.data.map(x=>x.revision),[3,2,1]);
  const restored=await request('/courses/'+courseId+'/restore',{method:'POST',body:{revision:rev,targetRevision:1}});assert.equal(restored.status,200);rev=restored.data.revision;
  assert.equal((await request('/courses/'+courseId)).data.course.chapters[0].blocks.length,0);
  const again=await request('/courses/'+courseId+'/restore',{method:'POST',body:{revision:rev,targetRevision:3}});assert.equal(again.status,200);rev=again.data.revision;
  assert.equal((await request('/courses/'+courseId)).data.course.chapters[0].blocks.length,3);
 });
 await t.test('HTML/JS assets are served with a separate sandbox policy',async()=>{
  const normal=await fetch(origin+'/');assert.equal(normal.status,200);assert.ok(!normal.headers.get('content-security-policy').includes("'unsafe-eval'"));
  const sandbox=await fetch(origin+'/sandbox.html');assert.ok(sandbox.headers.get('content-security-policy').includes('sandbox allow-scripts'));
  for(const path of ['/app.js','/core.js','/renderer.js','/styles.css','/course.css','/sandbox.js'])assert.equal((await fetch(origin+path)).status,200);
  assert.equal((await fetch(origin+'/.env')).status,404);
 });
 await t.test('reopening the database preserves courses and accounts',async()=>{
  await new Promise(r=>app.server.close(r));await launch();const r=await request('/courses/'+courseId);assert.equal(r.status,200);assert.equal(r.data.revision,rev);assert.equal(r.data.course.chapters[0].blocks.length,3);
 });
 await t.test('password rotation revokes other sessions and logout revokes current session',async()=>{
  const other={};await request('/login',{method:'POST',body:{email:'author@example.org',password:'long-secret-password'},session:other});
  assert.equal((await request('/password',{method:'POST',session:author,body:{oldPassword:'wrong-password',newPassword:'another-long-password'}})).status,403);
  assert.equal((await request('/password',{method:'POST',session:author,body:{oldPassword:'long-secret-password',newPassword:'another-long-password'}})).status,200);
  assert.equal((await request('/courses',{session:other})).status,401);
  assert.equal((await request('/logout',{method:'POST',session:author,body:{}})).status,200);
  assert.equal((await request('/courses',{session:author})).status,401);
 });
 await t.test('deletion is owner/admin only and cascades resources',async()=>{
  assert.equal((await request('/courses/'+courseId,{method:'DELETE',session:viewer,body:{revision:rev}})).status,403);
  assert.equal((await request('/courses/'+courseId,{method:'DELETE',body:{revision:rev-1}})).status,409);
  assert.equal((await request('/courses/'+courseId,{method:'DELETE',body:{revision:rev}})).status,200);
  assert.equal((await request('/assets/'+asset.id)).status,404);assert.equal((await request('/courses/'+courseId+'/history')).status,404);
 });
 await t.test('SVG images upload, deduplicate, share and import securely',()=>verifySvgImages({request,newCourse,newBlock}));
 await t.test('alignment, nonbreaking spaces and copied chapters roundtrip through JSON and public viewing',()=>verifyTypography({request:request,newCourse,newBlock,duplicateChapter}));
 await t.test('course copies isolate files, report size and preserve required image hotspots through import and sharing',()=>verifyHotspotsAndCopies({request:request,newCourse,newBlock,viewer}));
 await t.test('video and documents upload, share, copy and export with download headers',()=>verifyVideoFiles({request:request,newCourse,newBlock}));
 await t.test('tables preserve formatting and nesting through save, sharing, JSON import and copying',()=>verifyTables({request:request,newCourse,newBlock}));
 await t.test('knowledge checks preserve answer keys and image assets through public viewing, import, copying and removal',()=>verifyCheckTests({request:request,newCourse,newBlock}));
 await t.test('five exercise types preserve nested media, identities and JSON structure in all transfers',()=>verifyExercises({request:request,newCourse,newBlock,newQuestion}));
 await t.test('final tests retain bank pins, shared question links and following chapters across import, copying and public viewing',()=>verifyFinalTests({request:request,newCourse,newBlock,newQuestion}));
 await t.test('standalone server serves the XLSX template and its local ZIP module',async()=>{for(const path of ['/question-template.xlsx','/vendor/fflate.js']){const response=await fetch(origin+path);assert.equal(response.status,200);assert.match(response.headers.get('content-type'),path.endsWith('.xlsx')?/spreadsheetml/:/javascript/);}});
 await t.test('entry test chapter and final-test mappings survive storage, JSON import, copying and public sharing',()=>verifyEntryTests({request:request,newCourse,newBlock}));
 await t.test('steps retain branching targets, completion actions and nested media across storage, JSON, copying and public viewing',()=>verifySteps({request:request,newCourse,newBlock}));
 await t.test('JSON and ZIP source backups restore the full library, including unregistered files and identical files with distinct names',()=>verifySourceBackups({request,newCourse,newBlock}));
 await t.test('course defaults, motion and XLSX download capabilities survive storage, copying and archive checks',()=>verifyCourseOptions({request:request,newCourse,newBlock}));
});
