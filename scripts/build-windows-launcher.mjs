import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
if(process.platform!=='win32')throw Error('Build launcher on Windows');
const out=resolve(process.argv[2]||'releases/Course Studio.exe');await mkdir(resolve(out,'..'),{recursive:true});
const compiler=join(process.env.WINDIR||'C:/Windows','Microsoft.NET/Framework64/v4.0.30319/csc.exe');
execFileSync(compiler,['/nologo','/target:winexe','/platform:anycpu','/codepage:65001','/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/out:'+out,'/win32icon:'+resolve('scripts/windows/course-studio.ico'),resolve('scripts/windows/Launcher.cs')],{stdio:'inherit'});console.log(out);
