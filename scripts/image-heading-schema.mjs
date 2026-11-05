export function addImageHeadingSchema(schema){
 function patch(content){content.properties.verticalAlign={enum:['top','center','bottom']};content.properties.heading={type:'string',maxLength:100000};const rich=content.properties.rich;if(rich?.properties?.body)rich.properties.heading=structuredClone(rich.properties.body);}
 function visit(value){if(!value||typeof value!=='object')return;if(value.properties?.type?.const==='image')patch(value.properties.content);if(value.properties?.kind?.const==='image')patch(value);for(const child of Object.values(value))if(child&&typeof child==='object')visit(child);}
 visit(schema);return schema;
}
