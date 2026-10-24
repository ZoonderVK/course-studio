export function el(tag,attrs={},...children){
 const node=document.createElement(tag);
 for(const [key,value]of Object.entries(attrs)){
  if(key==='class')node.className=value;
  else if(key==='style'){
   for(const [name,styleValue]of Object.entries(value)){
    // Custom properties must enter the CSS declaration, not become JS expandos.
    if(name.startsWith('--'))node.style.setProperty(name,String(styleValue));
    else node.style[name]=styleValue;
   }
  }else if(key.startsWith('on'))node.addEventListener(key.slice(2).toLowerCase(),value);
  else if(value!==undefined&&value!==null)node.setAttribute(key,value);
 }
 for(const child of children.flat(Infinity))if(child!==null&&child!==undefined)node.append(child instanceof Node?child:document.createTextNode(String(child)));
 return node;
}
