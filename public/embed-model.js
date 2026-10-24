export const embedReferrers={'no-referrer':'Не передавать адрес страницы','strict-origin-when-cross-origin':'Стандартная политика браузера','origin':'Только адрес сайта','same-origin':'Только внутри своего сайта'};
const https=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
const decode=value=>value.replace(/&(?:amp|quot|apos|lt|gt|#(x[\da-f]+|\d+));/gi,(m,n)=>{if(n){const code=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n);return code>0&&code<=0x10ffff?String.fromCodePoint(code):'�';}return {'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>'}[m.toLowerCase()];});
export function parseEmbedInput(input){
 const value=String(input).trim();if(!value)return {url:''};if(https(value)&&!value.includes('<'))return {url:value};
 let attrs={};
 if(typeof DOMParser==='function'){
  const doc=new DOMParser().parseFromString(value,'text/html'),frames=doc.querySelectorAll('iframe');if(frames.length!==1||doc.body.children.length!==1||doc.body.firstElementChild!==frames[0]||[...doc.body.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))throw Error('Вставьте HTTPS-ссылку или один полный код <iframe> без других элементов.');
  attrs=Object.fromEntries([...frames[0].attributes].map(a=>[a.name.toLowerCase(),a.value]));
 }else{
  // Pure fallback for validators/tests. Browser authoring uses the inert HTML parser above.
  const match=value.match(/^<iframe\b((?:[^>"']|"[^"]*"|'[^']*')*)>\s*(?:<\/iframe\s*>)?$/i);if(!match)throw Error('Вставьте HTTPS-ссылку или один полный код <iframe> без других элементов.');
  for(const a of match[1].matchAll(/([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)){const key=a[1].toLowerCase();if(!Object.hasOwn(attrs,key))attrs[key]=decode(a[2]??a[3]??a[4]??'');}
 }
 if(Object.hasOwn(attrs,'srcdoc'))throw Error('Для srcdoc используйте блок «HTML / CSS / JS». Здесь нужен iframe с HTTPS-адресом src.');
 if(!https(attrs.src))throw Error('У iframe должен быть полный HTTPS-адрес в атрибуте src.');
 const result={url:attrs.src,allowFullscreen:Object.hasOwn(attrs,'allowfullscreen')||String(attrs.allow||'').split(';').some(p=>p.trim().split(/\s+/)[0]==='fullscreen')};
 if(attrs.title?.trim())result.title=attrs.title.trim().slice(0,500);
 if(/^\d+(?:px)?$/i.test(attrs.height||''))result.height=Math.max(100,Math.min(2000,parseInt(attrs.height,10)));
 const policy=attrs.referrerpolicy?.toLowerCase();if(Object.hasOwn(embedReferrers,policy))result.referrerPolicy=policy;
 return result;
}
export function validEmbedOptions(c){return (c.allowFullscreen===undefined||typeof c.allowFullscreen==='boolean')&&(c.referrerPolicy===undefined||Object.hasOwn(embedReferrers,c.referrerPolicy));}
export function embedSandbox(url,origin=globalThis.location?.origin){let same=true;try{same=!origin||new URL(url).origin===origin;}catch{}return 'allow-scripts allow-forms allow-presentation'+(same?'':' allow-same-origin');}
