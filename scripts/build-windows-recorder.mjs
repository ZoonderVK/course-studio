import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
if(process.platform!=='win32')throw Error('Build native recorder on Windows');
const dir=resolve('public/recorder');await mkdir(dir,{recursive:true});const compiler=join(process.env.WINDIR||'C:/Windows','Microsoft.NET/Framework64/v4.0.30319/csc.exe');
execFileSync(compiler,['/nologo','/target:winexe','/platform:anycpu','/codepage:65001','/optimize+','/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.Web.Extensions.dll','/reference:System.IO.Compression.dll','/out:'+join(dir,'course-studio-recorder.exe'),...['RecorderNative.cs','RecorderForms.cs','RecorderProgram.cs'].map(f=>resolve('scripts/windows',f))],{stdio:'inherit'});
await import('./package-recorder.mjs');
