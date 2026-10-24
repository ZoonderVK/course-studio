// Learner-only, progressive enhancement: without observers or with reduced motion all content stays visible.
export function createBlockReveal({root,enabled=true}={}){
 const seen=new WeakSet(),pending=new Set(),reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');let observer=null;
 const show=node=>{pending.delete(node);node.classList.remove('block-reveal-pending');};
 const stop=()=>{observer?.disconnect();observer=null;for(const node of pending)show(node);};
 const changed=()=>{if(reduced.matches)stop();};reduced?.addEventListener?.('change',changed);
 if(enabled&&!reduced?.matches&&typeof IntersectionObserver==='function')observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){show(entry.target);observer.unobserve(entry.target);}},{root:root||null,threshold:0,rootMargin:'0px 0px -24px 0px'});
 return {refresh(container){if(!observer)return;for(const node of container.querySelectorAll('.course-block')){if(seen.has(node))continue;seen.add(node);pending.add(node);node.classList.add('block-reveal','block-reveal-pending');observer.observe(node);}},destroy(){stop();reduced?.removeEventListener?.('change',changed);}};
}
