// Content addressed identities deduplicate concurrent uploads without a schema migration.
export async function assetIdentity(courseId,bytes){
 const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
 const digest=hex(await crypto.subtle.digest('SHA-256',bytes));
 const value=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(courseId+':'+digest))).slice(0,32).split('');value[12]='5';value[16]='8';const s=value.join('');
 return `${s.slice(0,8)}-${s.slice(8,12)}-${s.slice(12,16)}-${s.slice(16,20)}-${s.slice(20)}`;
}
