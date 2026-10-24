const identityAttributes=['data-list-item-id','data-part-id','data-item-id','data-block-id'];
function anchors(root,top){return [...root.querySelectorAll('[data-list-item-id],[data-part-id],[data-item-id],[data-block-id]')].map(node=>{const rect=node.getBoundingClientRect(),attr=identityAttributes.find(key=>node.hasAttribute(key));return {attr,id:node.getAttribute(attr),offset:rect.top-top,score:rect.top<=top+24&&rect.bottom>top+24?Math.abs(rect.top-top)*.001:Math.abs(rect.top-top)+100000};}).sort((a,b)=>a.score-b.score).slice(0,12);}
export function captureViewport(doc=document,win=window){
 const boxes=['canvas','properties'].map(id=>{const node=doc.getElementById(id);return node?{id,top:node.scrollTop,left:node.scrollLeft,anchors:anchors(node,node.getBoundingClientRect().top)}:null;}).filter(Boolean);
 return {x:win.scrollX,y:win.scrollY,boxes,anchors:anchors(doc,0),details:[...doc.querySelectorAll('details[data-ui-key][open]')].map(n=>n.dataset.uiKey)};
}
export function restoreViewport(state,doc=document,win=window){
 if(!state)return;for(const node of doc.querySelectorAll('details[data-ui-key]'))node.open=state.details.includes(node.dataset.uiKey);
 function shift(root,candidates,top,apply){for(const saved of candidates){const node=[...root.querySelectorAll('['+saved.attr+']')].find(n=>n.getAttribute(saved.attr)===saved.id);if(node){apply(node.getBoundingClientRect().top-top-saved.offset);break;}}}
 for(const saved of state.boxes){const node=doc.getElementById(saved.id);if(!node)continue;node.scrollTop=saved.top;node.scrollLeft=saved.left;shift(node,saved.anchors,node.getBoundingClientRect().top,delta=>node.scrollTop+=delta);}
 win.scrollTo({left:state.x,top:state.y,behavior:'instant'});if(!state.boxes.some(b=>doc.getElementById(b.id)?.scrollHeight>doc.getElementById(b.id)?.clientHeight+1))shift(doc,state.anchors,0,delta=>win.scrollTo({left:state.x,top:win.scrollY+delta,behavior:'instant'}));
}
