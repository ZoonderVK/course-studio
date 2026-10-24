// Keep the learner viewport in sync after browser chrome, keyboard and orientation changes.
export function syncCourseViewport(node,{view=node.ownerDocument?.defaultView||globalThis.window}={}){
 if(!view?.addEventListener)return ()=>{};
 const viewport=view.visualViewport;let frame=null,closed=false,last='';
 function update(){frame=null;if(closed)return;const height=(!viewport?.scale||Math.abs(viewport.scale-1)<.01?viewport?.height:0)||view.innerHeight;if(!Number.isFinite(height)||height<=0)return;const value=Math.round(height*100)/100+'px';if(value!==last){node.style.setProperty('--course-viewport-height',value);last=value;}}
 function schedule(){if(closed||frame!==null)return;if(view.requestAnimationFrame)frame=view.requestAnimationFrame(update);else update();}
 const events=['resize','orientationchange','pageshow'];for(const event of events)view.addEventListener(event,schedule);viewport?.addEventListener('resize',schedule);viewport?.addEventListener('scroll',schedule);node.ownerDocument?.addEventListener?.('visibilitychange',schedule);update();
 return ()=>{closed=true;if(frame!==null)view.cancelAnimationFrame?.(frame);for(const event of events)view.removeEventListener(event,schedule);viewport?.removeEventListener('resize',schedule);viewport?.removeEventListener('scroll',schedule);node.ownerDocument?.removeEventListener?.('visibilitychange',schedule);};
}
