import {mkdir,copyFile,chmod} from 'node:fs/promises';
import {constants} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileDigest} from './database-transfer.js';
export const safeStorageKey=key=>typeof key==='string'&&/^[a-f0-9]{2}\/[a-f0-9]{64}$/.test(key);
export async function copyVerifiedAsset(a,source,target){
 if(!safeStorageKey(a.storage_key)||a.sha256!==a.storage_key.slice(3)||!Number.isSafeInteger(a.size)||a.size<0)throw Error('Invalid media metadata');
 const path=join(source,a.storage_key),out=join(target,a.storage_key);await mkdir(dirname(out),{recursive:true,mode:0o700});try{await copyFile(path,out,constants.COPYFILE_EXCL);await chmod(out,0o600);}catch(e){if(e.code!=='EEXIST')throw e;}const actual=await fileDigest(out);if(actual.sha256!==a.sha256||actual.size!==a.size)throw Error('Corrupt or missing media: '+a.id);
}
