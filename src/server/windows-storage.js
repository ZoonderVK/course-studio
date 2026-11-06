import {execFileSync} from 'node:child_process';
import {resolve,win32} from 'node:path';
const drives=new Map();
export function isNetworkPath(file){
 if(process.platform!=='win32')return false;
 const root=win32.parse(resolve(file)).root;if(root.startsWith('\\\\'))return true;
 if(!drives.has(root)){const drive=root.slice(0,2);if(!/^[a-z]:$/i.test(drive))throw Error('Не удалось определить диск SQLite');const value=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',"[Console]::Write(([System.IO.DriveInfo]::new('"+drive+"\\')).DriveType.ToString())"],{encoding:'utf8',windowsHide:true}).trim();drives.set(root,value);}
 return drives.get(root)==='Network';
}
export function assertLocalSqlite(file){if(file!==':memory:'&&isNetworkPath(file))throw Error('Рабочую SQLite нельзя открывать на сетевом диске. Откройте общую папку через Course Studio.exe: он использует файловые исходники и локальный индекс.');}
