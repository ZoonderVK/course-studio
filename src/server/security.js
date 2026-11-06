import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
export const token=()=>randomBytes(32).toString('hex');
export const hash=value=>createHash('sha256').update(value).digest('hex');
export function passwordHash(password){const salt=randomBytes(16).toString('hex');return `${salt}:${scryptSync(password,salt,64).toString('hex')}`;}
export function verifyPassword(password,stored){const [salt,expected]=stored.split(':');const actual=scryptSync(password,salt,64);return timingSafeEqual(actual,Buffer.from(expected,'hex'));}
export async function sessionUser(db,req){
  const cookies=Object.fromEntries((req.headers.cookie||'').split(';').map(c=>c.trim().split('=')));
  const key=cookies.cs_session;if(!key)return null;
  const row=(await db.get('SELECT u.id,u.email,u.name,u.role,s.csrf FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?',hash(key),Date.now()));return row||null;
}
export async function setSession(db,res,user,secure){
  (await db.run('DELETE FROM sessions WHERE expires_at<?',Date.now()));
  const session=token(),csrf=token();(await db.run('INSERT INTO sessions VALUES(?,?,?,?)',hash(session),user.id,Date.now()+86400000*7,csrf));
  res.setHeader('Set-Cookie',`cs_session=${session}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secure?'; Secure':''}`);return csrf;
}
