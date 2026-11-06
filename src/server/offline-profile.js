import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
import {randomUUID,randomBytes} from 'node:crypto';
export async function offlineProfile(db,config){
 if(!config.offline)return null;
 if(!['127.0.0.1','::1'].includes(config.host)||config.dbEngine!=='sqlite')throw Error('Локальная версия доступна только на этом компьютере.');
 let profile=config.authorProfile;
 if(!profile){try{profile=JSON.parse(await readFile(config.authorProfileFile,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;profile={id:randomUUID(),name:''};}}
 if(!/^[a-f0-9-]{36}$/.test(profile.id)||typeof profile.name!=='string'||profile.name.length>120)throw Error('Некорректная подпись автора');
 const user={id:profile.id,email:profile.id+'@offline.invalid',name:profile.name||'Автор',role:'admin',catalogShared:true,csrf:randomBytes(32).toString('hex')};
 async function save(name){
  if(typeof name!=='string'||!name.trim()||name.trim().length>120)throw Object.assign(Error('Укажите имя автора, до 120 символов'),{status:422});
  const next={id:profile.id,name:name.trim()};
  if(config.authorProfileFile){await mkdir(dirname(config.authorProfileFile),{recursive:true});const tmp=config.authorProfileFile+'.'+randomUUID()+'.part';await writeFile(tmp,JSON.stringify(next),{mode:0o600});await rename(tmp,config.authorProfileFile);}
  await db.transaction(async()=>{const existing=await db.get('SELECT 1 FROM users WHERE id=?',user.id);if(existing)await db.run('UPDATE users SET name=? WHERE id=?',next.name,user.id);else await db.run('INSERT INTO users VALUES(?,?,?,?,?,?)',user.id,user.email,next.name,'!offline-no-password','admin',new Date().toISOString());});
  profile=next;user.name=next.name;return user;
 }
 if(profile.name)await save(profile.name);
 return {get user(){return user;},get needsName(){return !profile.name;},save};
}
