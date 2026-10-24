// Explicit app-session transport also works when an embedded browser blocks cookies.
// Tokens never go into URLs. Storage failure falls back to this tab's memory.
export function createSessionTransport(storage,fetcher){
 const key='course-studio:session';let token=null;
 try{token=storage?.getItem(key)||null;}catch{}
 return {
  setToken(value){token=typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)?value:null;try{if(token)storage?.setItem(key,token);else storage?.removeItem(key);}catch{}},
  async fetch(url,options={}){const headers=new Headers(options.headers);if(token)headers.set('X-Course-Session',token);return fetcher(url,{...options,cache:'no-store',credentials:'same-origin',headers});}
 };
}
let storage;try{storage=globalThis.sessionStorage;}catch{}
export const sessionTransport=createSessionTransport(storage,(...args)=>globalThis.fetch(...args));
