// Extends the portable schema without rebuilding unrelated historical contracts.
export function addDialogueSchema(schema){
 const obj=(properties,required=Object.keys(properties))=>({type:'object',properties,required}),str=max=>({type:'string',maxLength:max}),id={type:'string',pattern:'^[a-f0-9-]{36}$'},media={type:'string',anyOf:[{const:''},{pattern:'^asset:[a-f0-9-]{36}$'},{format:'uri',pattern:'^https://'}]};
 const side=obj({name:str(120),src:media,showAvatar:{type:'boolean'},color:{type:'string',pattern:'^(?:|#[a-fA-F0-9]{6})$'}}),message=obj({id,side:{enum:['left','right']},body:str(100000),author:str(120)},['id','side','body']),content=obj({body:str(100000),left:side,right:structuredClone(side),messages:{type:'array',minItems:1,maxItems:200,items:message}});
 const variants=schema.properties.chapters.items.properties.blocks.items.oneOf,base=structuredClone(variants.find(v=>v.properties.type.const==='text'));base.properties.type={const:'dialogue'};base.properties.content=content;base.properties.required={const:false};const index=variants.findIndex(v=>v.properties.type.const==='dialogue');if(index<0)variants.push(base);else variants[index]=base;
 const part=obj({kind:{const:'dialogue'},id,...content.properties,style:structuredClone(base.properties.style)},['kind',...content.required]);
 function visit(value){if(!value||typeof value!=='object')return;if(value.properties?.parts?.items?.oneOf){const types=value.properties.parts.items.oneOf;if(!types.some(v=>v.properties.kind.const==='dialogue'))types.push(structuredClone(part));}for(const child of Object.values(value))if(child&&typeof child==='object')visit(child);}
 visit(schema);return schema;
}
