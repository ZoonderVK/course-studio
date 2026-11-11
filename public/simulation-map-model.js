import {simulationTargets,simulationHasCorrect,simulationTypes,nextSimulationAction} from './simulation-model.js';
export const simulationMapEnd='simulation-result';
export function simulationMapRoutes(c){
 const destination=(s,a)=>{const i=c.slides.indexOf(s);return a.type==='finish'||a.type==='next'&&i===c.slides.length-1?simulationMapEnd:a.type==='previous'?c.slides[Math.max(0,i-1)].id:a.type==='slide'?a.slideId:a.type==='error'?s.id:c.slides[i+1].id;};
 return c.slides.flatMap(s=>{const targets=simulationTargets(s),routes=targets.map(e=>({id:e.id,sourceId:s.id,targetId:destination(s,e.action),kind:e.action.type==='error'?'error':'element',elementType:e.type,label:simulationTypes[e.type]+': '+e.text,action:e.action}));
  if(!targets.length||!simulationHasCorrect(s))routes.push({id:s.id+'-continue',sourceId:s.id,targetId:destination(s,nextSimulationAction()),kind:'continue',label:'Кнопка «Далее»',action:null});
  if(c.mode==='practice'&&simulationHasCorrect(s))routes.push({id:s.id+'-exhausted',sourceId:s.id,targetId:destination(s,s.exhaustedAction),kind:'exhausted',label:'После последней ошибки',action:s.exhaustedAction});return routes;});
}
export function setSimulationMapRoute(c,routeId,type,slideId=''){
 const r=simulationMapRoutes(c).find(r=>r.id===routeId);if(!r?.action||r.kind==='error'||!['next','previous','slide','finish'].includes(type)||type==='slide'&&!c.slides.some(s=>s.id===slideId))return false;
 r.action.type=type;r.action.slideId=type==='slide'?slideId:'';return true;
}
export function moveSimulationElement(slide,id,to){const from=slide.elements.findIndex(e=>e.id===id);if(from<0||!Number.isInteger(to)||to<0||to>=slide.elements.length||to===from)return false;const [e]=slide.elements.splice(from,1);slide.elements.splice(to,0,e);return true;}
export function simulationMapLayout(c,routes=simulationMapRoutes(c)){
 const edges=new Map(c.slides.map(s=>[s.id,[]]));for(const r of routes)edges.get(r.sourceId)?.push(r.targetId);
 const levels=new Map([[c.slides[0].id,0]]),queue=[c.slides[0].id];for(let i=0;i<queue.length;i++){const id=queue[i];for(const to of edges.get(id)||[])if(to!==simulationMapEnd&&!levels.has(to)){levels.set(to,levels.get(id)+1);queue.push(to);}}
 const last=Math.max(...levels.values()),rows=new Map(),positions=new Map();for(const s of c.slides){const level=levels.get(s.id)??last+1,row=rows.get(level)||0;rows.set(level,row+1);positions.set(s.id,{x:48+level*320,y:70+row*240,reachable:levels.has(s.id)});}positions.set(simulationMapEnd,{x:48+(last+2)*320,y:70,reachable:routes.some(r=>r.targetId===simulationMapEnd&&levels.has(r.sourceId))});
 return {positions,width:Math.max(...[...positions.values()].map(p=>p.x))+290,height:Math.max(...[...positions.values()].map(p=>p.y))+240};
}
