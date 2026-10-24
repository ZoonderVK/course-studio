// Static vector images only. Tokenize the entire document, allow SVG drawing
// elements and local paint references; reject active or externally loaded content.
const elements=new Set('svg g defs title desc path rect circle ellipse line polyline polygon text tspan use symbol clipPath mask pattern linearGradient radialGradient stop filter feGaussianBlur feOffset feBlend feColorMatrix feComposite feFlood feMerge feMergeNode feDropShadow style'.split(' '));
function decode(value){
 return value.replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt);/gi,(all,key)=>{
  if(key[0]==='#'){const n=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):'\0';}
  return {amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'}[key]??'\0';
 });
}
function safeValue(raw){
 if(/&(?!(?:amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);)/i.test(raw))return false;
 const value=decode(raw);
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\\@<>]/.test(value))return false;
 // No CSS escapes, imports, remote fonts/images or executable URL schemes.
 if(/(?:javascript|vbscript|data|https?|file)\s*:|expression\s*\(|-moz-binding|behavior\s*:/i.test(value))return false;
 return !Array.from(value.matchAll(/url\s*\(([^)]*)\)/gi)).some(m=>!/^\s*['"]?#[\w:.-]+['"]?\s*$/.test(m[1]));
}
export function isStaticSvg(bytes){
 let source;try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/^\uFEFF/,'').trim();}catch{return false;}
 source=source.replace(/^<\?xml\s+[^?]*\?>\s*/,'');
 if(!source.startsWith('<svg')||/<!DOCTYPE|<!ENTITY|<\?xml|<!\[CDATA\[/i.test(source))return false;
 const stack=[];let root=false,closed=false,pos=0;
 while(pos<source.length){
  if(source.startsWith('<!--',pos)){const end=source.indexOf('-->',pos+4);if(end<0)return false;pos=end+3;continue;}
  if(source[pos]!=='<'){const end=source.indexOf('<',pos),text=source.slice(pos,end<0?undefined:end);if((!stack.length&&text.trim())||!safeValue(text))return false;pos=end<0?source.length:end;continue;}
  const token=/^<\s*(\/)?([A-Za-z][\w.-]*)(\s[^<>]*?)?\s*(\/?)>/.exec(source.slice(pos));if(!token)return false;
  const [,closing,name,attrs='',self]=token;if(!elements.has(name)||closed)return false;
  if(closing){if(attrs.trim()||self||stack.pop()!==name)return false;if(!stack.length)closed=true;}
  else{
   if(!root){if(name!=='svg')return false;root=true;}else if(!stack.length)return false;
   let rest=attrs;const seen=new Set();while(rest.trim()){
    const a=/^\s+([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(rest);if(!a)return false;
    const key=a[1],value=a[2]??a[3];if(seen.has(key)||/^on/i.test(key)||(!key.startsWith('xmlns')&&!safeValue(value)))return false;seen.add(key);
    if(key.startsWith('xmlns')&&!((key==='xmlns'&&value==='http://www.w3.org/2000/svg')||(key==='xmlns:xlink'&&value==='http://www.w3.org/1999/xlink')))return false;
    if(key.includes(':')&&!['xmlns:xlink','xml:space','xlink:href'].includes(key))return false;
    if(['href','xlink:href'].includes(key)&&!/^#[\w:.-]+$/.test(decode(value)))return false;
    rest=rest.slice(a[0].length);
   }
   if(!self)stack.push(name);else if(!stack.length)closed=true;
  }
  pos+=token[0].length;
 }
 return root&&closed&&!stack.length;
}
export const svgHeaders=mime=>mime==='image/svg+xml'?{'Content-Security-Policy':"sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src 'none'; object-src 'none'; base-uri 'none'"}:{};
