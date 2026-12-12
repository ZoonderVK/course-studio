// Verify the actual extracted Windows distribution with its bundled Node and EXE.
// All workspace, profiles and optional loopback SMB shares are disposable.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,open,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
if(process.platform!=='win32')throw Error('Portable acceptance requires Windows');
const version=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version,archive=resolve(process.argv[2]||'releases/course-studio-'+version+'-windows-x64.zip'),root=await mkdtemp(join(tmpdir(),'Course Studio Отдел СДО ')),dest=join(root,'Распакованная программа'),home=join(dest,'CourseStudio');
const ps=script=>execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8',stdio:['ignore','pipe','pipe']}),quote=text=>"'"+text.replaceAll("'","''")+"'";
let share,drive;
try{
 await mkdir(dest);
 // Pass Unicode paths through Node rather than tar's Windows argument decoding.
 const zip=await open(archive,'r');
 try{execFileSync('tar.exe',['-xf','-'],{cwd:dest,stdio:[zip.fd,'inherit','inherit']});}
 finally{await zip.close();}
 for(const match of (await readFile(join(home,'START-HERE.md'),'utf8')).matchAll(/\]\(([^)]+\.md)\)/g))if(!/^https?:/.test(match[1]))assert.ok((await stat(join(home,match[1]))).isFile(),'Missing installation guide: '+match[1]);
 const node=join(home,'runtime/node.exe'),exe=join(home,'Course Studio.exe');assert.ok((await stat(exe)).size>0);await assert.rejects(()=>stat(join(home,'mysql')),{code:'ENOENT'});await assert.rejects(()=>stat(join(home,'.env')),{code:'ENOENT'});
 const ffmpeg=join(home,'runtime/ffmpeg.exe');
 const encoders=execFileSync(ffmpeg,['-hide_banner','-encoders'],{encoding:'utf8'});
 for(const encoder of ['libx264','libwebp','png','mjpeg'])assert.ok(encoders.includes(encoder),'Missing FFmpeg encoder '+encoder);
 const icons=ps(`Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public static class CourseStudioShell { [DllImport("shell32.dll", CharSet=CharSet.Unicode)] public static extern uint ExtractIconEx(string file, int index, IntPtr large, IntPtr small, uint count); }'; [CourseStudioShell]::ExtractIconEx(${quote(exe)}, -1, [IntPtr]::Zero, [IntPtr]::Zero, 0)`);
 assert.equal(icons.trim(),'1','Windows launcher must contain the Course Studio icon group');
 const env={...process.env,TEST_DB_ENGINE:'sqlite',NO_BROWSER:'true',COURSE_STUDIO_LOCAL_HOME:join(root,'Профиль автора')};delete env.TEST_MYSQL_URL;delete env.TEST_MYSQL_BIN;delete env.NODE_TEST_CONTEXT;
 execFileSync(node,['--test','tests/api.test.js','tests/distribution.test.js','tests/media-compression.test.mjs','tests/workspace.test.mjs','tests/sqlite-store.test.mjs'],{cwd:join(home,'app'),env,stdio:'inherit',timeout:180000});
 const workspace=join(root,'Исходники курсов');await mkdir(workspace);execFileSync(exe,['--self-test','--workspace',workspace],{cwd:home,env,stdio:'inherit',timeout:45000});
 console.log('Actual ZIP: Unicode/spaces, bundled Node, native EXE, no-account library, legacy conversion and exports verified.');
 if(process.env.TEST_SMB==='true'){
  share='CourseStudioCI'+randomUUID().replaceAll('-','').slice(0,12);const shared=join(root,'Сетевая папка');await mkdir(shared);
  // No firewall changes or installed services. CI Windows already supplies SMB.
  ps('$ErrorActionPreference="Stop"; New-SmbShare -Name '+quote(share)+' -Path '+quote(shared)+' -FullAccess ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) | Out-Null');
  drive=ps("$letters=@('Z','Y','W','V'); foreach($l in $letters){if(-not(Test-Path ($l+':\\'))){[Console]::Write($l);break}} ").trim();if(!drive)throw Error('No free test drive');
  execFileSync('net.exe',['use',drive+':','\\\\127.0.0.1\\'+share,'/persistent:no'],{stdio:'inherit'});
  execFileSync(node,['--test','tests/workspace.test.mjs'],{cwd:join(home,'app'),env:{...env,TEST_SHARED_ROOT:drive+':\\'},stdio:'inherit',timeout:180000});
  execFileSync(exe,['--self-test','--workspace',drive+':\\'],{cwd:home,env,stdio:'inherit',timeout:45000});
  console.log('Mapped SMB drive: independent processes, shared media, Unicode, conflict protection and native EXE verified.');
 }
}finally{
 if(drive)try{execFileSync('net.exe',['use',drive+':','/delete','/y'],{stdio:'inherit'});}catch{}
 if(share)try{ps('Remove-SmbShare -Name '+quote(share)+' -Force -ErrorAction SilentlyContinue');}catch{}
 await rm(root,{recursive:true,force:true,maxRetries:20,retryDelay:250});
}
