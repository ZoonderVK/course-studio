import {el} from './dom.js';
import {resolveMedia} from './media-viewer.js';
export const VIDEO_RATES=[.5,1,1.1,1.2,1.3,1.4,1.5,2];
export function videoSource(src){if(!src)return {type:'empty'};if(src.startsWith('asset:')||src.startsWith('/api/public/')||/^assets\/[a-f0-9-]+\.[a-z0-9]+$/.test(src))return {type:'direct',url:src};try{const u=new URL(src);if(u.protocol!=='https:')throw Error();const h=u.hostname.replace(/^www\./,'');if(h==='youtu.be'||h==='youtube.com'||h==='m.youtube.com'){const id=h==='youtu.be'?u.pathname.slice(1).split('/')[0]:u.searchParams.get('v')||u.pathname.split('/').filter(Boolean).at(-1);return /^[\w-]{11}$/.test(id)?{type:'youtube',id}:{type:'invalid'};}if(h==='rutube.ru'){const id=u.pathname.match(/(?:video|embed)\/([a-f0-9]{32})/i)?.[1];return id?{type:'rutube',id,privateKey:u.searchParams.get('p')||''}:{type:'invalid'};}if(h==='kinescope.io'){const id=u.pathname.split('/').filter(Boolean).at(-1);return /^[\w-]+$/.test(id||'')?{type:'kinescope',id}:{type:'invalid'};}return {type:'direct',url:src};}catch{return {type:'invalid'};}}
export function watchTracker(initial={}){let frontier=Number.isFinite(initial.frontier)?Math.max(0,Math.min(604800,initial.frontier)):0,last=0,wall=0,complete=false,wasPlaying=false;return {sample(time,duration,playing,rate=1,now=performance.now()){if(!Number.isFinite(time)||!Number.isFinite(duration)||duration<=0)return {complete:false,frontier};const delta=time-last,elapsed=(now-wall)/1000;if((playing||(wasPlaying&&time>=duration*.98))&&wall&&delta>=0&&delta<=Math.max(1.5,elapsed*Math.min(2,Math.max(.5,rate))+1)&&last<=frontier+1.5)frontier=Math.max(frontier,time);last=time;wall=now;wasPlaying=!!playing;if(frontier>=duration*.98)complete=true;return {complete,frontier};},resetPosition(time){last=time;wall=0;},get frontier(){return frontier;}};}
export function fileBadge(name=''){const ext=name.split('.').length>1?name.split('.').pop().toUpperCase().slice(0,12):'';return ({PDF:'PDF',DOC:'W',DOCX:'W',XLS:'X',XLSX:'X',CSV:'X',PPT:'P',PPTX:'P',ZIP:'ZIP',RAR:'RAR',TXT:'TXT'})[ext]||'Файл'+(ext?' · '+ext:'');}
export function renderDownload(c,o={},text){
 const box=el('div',{class:'download-material'}),link=el('button',{type:'button',class:'download-action',disabled:!c.src?'':undefined},'↓ Скачать'),status=el('span',{class:'download-status',role:'status','aria-live':'polite'});let busy=false;
 box.append(el('div',{class:'document-badge'},fileBadge(c.filename)),el('div',{class:'download-description'},text('h3',c.heading||c.filename||'Добавьте файл',c.rich?.heading,'heading',o.editing),text('div',c.body,c.rich?.body,'body',o.editing),el('small',{},c.filename)),link,status);
 link.onclick=async()=>{if(busy||!c.src)return;busy=true;link.disabled=true;link.setAttribute('aria-busy','true');link.replaceChildren(el('span',{class:'download-spinner','aria-hidden':'true'}),' Подготавливаем…');status.textContent='Подготавливаем файл для скачивания…';
 try{const media=await resolveMedia(c.src),a=el('a',{href:media.url,download:c.filename||c.heading||'file'});document.body.append(a);a.click();a.remove();setTimeout(media.release,60000);link.textContent='✓ Скачивание началось';status.textContent='Файл передан браузеру. Проверьте список загрузок.';if(!o.editing)o.onVisit?.(0);await new Promise(resolve=>setTimeout(resolve,3000));}
 catch{status.textContent='Не удалось скачать файл. Повторите попытку.';}
 finally{busy=false;link.disabled=false;link.removeAttribute('aria-busy');link.textContent='↓ Скачать ещё раз';}
 };return box;
}
export function videoComplete({lockSeek,time,duration,contiguous}){return contiguous||(!lockSeek&&Number.isFinite(time)&&Number.isFinite(duration)&&duration>0&&time>=duration*.98);}
const videoHistory=new Map();
const scripts=new Map();function sdk(url,callback,existing){if(existing())return Promise.resolve(existing());if(!scripts.has(url))scripts.set(url,new Promise((resolve,reject)=>{const prev=window[callback];window[callback]=value=>{prev?.(value);resolve(value||existing());};const script=el('script',{src:url});script.onerror=()=>{scripts.delete(url);reject(Error('Видеосервис недоступен'));};document.head.append(script);setTimeout(()=>reject(Error('Видеосервис не ответил. Проверьте соединение.')),20000);}));return scripts.get(url);}
// Paint a small, decorative copy from the existing decoder. No second stream or audio.
export function videoBackdrop(video,stage){
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let canvas,context,frame,lastPaint=-Infinity;
 function stop(){
  if(frame!=null)video.cancelVideoFrameCallback(frame);
  frame=null;
 }
 function draw(){
  if(!context||video.readyState<2)return;
  try{
   context.drawImage(video,0,0,canvas.width,canvas.height);
  }catch{
   // Protected video may be playable without allowing frame copies.
   context=null;
   canvas.remove();
   stop();
  }
 }
 function update(now){
  frame=null;
  if(now-lastPaint>=65){draw();lastPaint=now;}
  schedule();
 }
 function schedule(){
  if(context&&!motion.matches&&!video.paused&&!video.ended&&frame==null&&video.requestVideoFrameCallback)
   frame=video.requestVideoFrameCallback(update);
 }
 function layout(){
  stop();
  const portrait=video.videoHeight>video.videoWidth&&video.videoWidth>0;
  stage.classList.toggle('is-portrait',portrait);
  if(!portrait){
   canvas?.remove();
   canvas=context=null;
   return;
  }
  if(!canvas){
   canvas=el('canvas',{'aria-hidden':'true',class:'video-backdrop'});
   context=canvas.getContext('2d');
   if(context)stage.prepend(canvas);
  }
  canvas.height=192;
  canvas.width=Math.max(1,Math.round(canvas.height*video.videoWidth/video.videoHeight));
  draw();
  schedule();
 }
 const events={loadedmetadata:layout,resize:layout,loadeddata:draw,seeked:draw,playing:schedule,pause:stop,ended:stop};
 if(!video.requestVideoFrameCallback)events.timeupdate=()=>{if(!motion.matches)draw();};
 for(const [name,handler] of Object.entries(events))video.addEventListener(name,handler);
 motion.addEventListener('change',layout);
 return ()=>{
  stop();
  motion.removeEventListener('change',layout);
  for(const [name,handler] of Object.entries(events))video.removeEventListener(name,handler);
  canvas?.remove();
 };
}

export function renderVideo(c,o={},text){
 const restored=o.videoState||{};const key=JSON.stringify(c);if(videoHistory.size>200)videoHistory.delete(videoHistory.keys().next().value);const memory=o.editing?{tracker:watchTracker(),complete:false}:o.videoState?{tracker:watchTracker(restored),complete:false}:videoHistory.get(key)||{tracker:watchTracker(),complete:false};if(!o.editing)videoHistory.set(key,memory);
 const root=el('div',{class:'studio-video'}),screen=el('div',{class:'video-screen',tabindex:'0','aria-label':'Видеоплеер'}),stage=el('div',{class:'video-stage'}),status=el('p',{class:'video-status',role:'status'},'Подключаем видео…'),load=el('button',{type:'button',class:'video-load'},'Повторить загрузку'),controls=el('div',{class:'video-controls'}),clock=el('span',{},'0:00 / 0:00'),range=el('input',{type:'range',min:0,max:100,step:.1,value:0,'aria-label':'Позиция видео'}),rate=el('select',{'aria-label':'Скорость видео'},...VIDEO_RATES.map(v=>el('option',{value:v,selected:v===1?'':undefined},v+'×'))),tracker=memory.tracker,type=videoSource(c.src);
 let hideTimer=null,oldOverflow=null;function expanded(value){screen.classList.toggle('is-expanded',value);if(value){oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';}else if(oldOverflow!==null){document.body.style.overflow=oldOverflow;oldOverflow=null;}fullscreenChanged();}
const external=['youtube','rutube','kinescope'].includes(type.type);if(external)screen.classList.add('external-video');
 let api=null,timer=null,release=()=>{},duration=0,time=0,playing=false,speed=1,finished=o.visited?.has(0)||memory.complete||false,dead=false,busy=false;
 const invoke=fn=>Promise.resolve().then(fn).catch(e=>{status.textContent=e.message||'Не удалось выполнить действие';if(!api&&!dead){load.disabled=false;stage.replaceChildren(load);stage.classList.remove('is-loading');}});
 const toggle=()=>{showControls();return invoke(()=>playing?api?.pause():api?.play());};
 const play=el('button',{type:'button','aria-label':'Воспроизвести',title:'Воспроизвести',onclick:toggle},'▶'),restart=el('button',{type:'button','aria-label':'Начать заново',title:'Начать заново',onclick:()=>{showControls();invoke(async()=>{tracker.resetPosition(0);await api?.seek(0);await api?.play();});}},'↺'),full=el('button',{type:'button','aria-label':'На весь экран',title:'На весь экран',onclick:()=>{showControls();invoke(async()=>{if(screen.classList.contains('is-expanded')){expanded(false);return;}const active=document.fullscreenElement||document.webkitFullscreenElement;try{if(active){if(document.exitFullscreen)await document.exitFullscreen();else document.webkitExitFullscreen?.();}else if(screen.requestFullscreen)await screen.requestFullscreen();else if(screen.webkitRequestFullscreen)screen.webkitRequestFullscreen();else if(api?.fullscreen)await api.fullscreen();else expanded(true);}catch{if(api?.fullscreen){try{await api.fullscreen();}catch{expanded(true);}}else expanded(true);}});}},'⛶');
 function fullscreenChanged(){const active=(document.fullscreenElement||document.webkitFullscreenElement)===screen||screen.classList.contains('is-expanded');screen.dataset.fullscreen=String(active);full.textContent=active?'⤢':'⛶';full.setAttribute('aria-label',active?'Выйти из полного экрана':'На весь экран');full.title=full.getAttribute('aria-label');showControls();}
 function showControls(){screen.classList.remove('controls-hidden');clearTimeout(hideTimer);hideTimer=setTimeout(()=>{if(api&&!controls.querySelector(':focus-visible'))screen.classList.add('controls-hidden');},3000);}
 screen.addEventListener('pointermove',showControls);screen.addEventListener('pointerdown',showControls);screen.addEventListener('keydown',e=>{showControls();if(e.target===screen&&[' ','Enter'].includes(e.key)){e.preventDefault();toggle();}});screen.addEventListener('focusin',showControls);controls.addEventListener('focusin',showControls);controls.addEventListener('focusout',showControls);function escapeExpanded(e){if(e.key==='Escape'&&screen.classList.contains('is-expanded')){e.preventDefault();expanded(false);}}document.addEventListener('keydown',escapeExpanded);document.addEventListener('fullscreenchange',fullscreenChanged);document.addEventListener('webkitfullscreenchange',fullscreenChanged);
 const stamp=t=>Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00';
 function paint(){clock.textContent=stamp(time)+' / '+stamp(duration);range.value=duration?time/duration*100:0;range.disabled=!api||!duration||(c.lockSeek&&!finished&&!o.editing);play.textContent=playing?'❚❚':'▶';play.setAttribute('aria-label',playing?'Пауза':'Воспроизвести');play.title=play.getAttribute('aria-label');play.disabled=!api;restart.disabled=!api;rate.disabled=!api||type.type==='rutube';}
 function sample(t,d,p,r=1){time=Number(t);duration=Number(d);playing=!!p;speed=Number(r)||1;if(!Number.isFinite(time)||!Number.isFinite(duration))return;const result=tracker.sample(time,duration,playing,speed);if(c.lockSeek&&!finished&&!o.editing&&time>result.frontier+1.5){invoke(()=>api?.seek(result.frontier));time=result.frontier;}if(videoComplete({lockSeek:c.lockSeek,time,duration,contiguous:result.complete})&&!finished){finished=true;memory.complete=true;status.textContent='✓ Видео просмотрено';if(!o.editing)o.onVisit?.(0);}if(!o.editing)o.onVideoState?.({time,frontier:tracker.frontier,rate:speed});paint();}
 range.oninput=()=>{if(c.lockSeek&&!finished&&!o.editing)return;const next=Number(range.value)/100*duration;tracker.resetPosition(next);invoke(()=>api?.seek(next));};rate.onchange=()=>invoke(async()=>{await api?.rate(Number(rate.value));});
 const timeline=el('div',{class:'video-timeline'},range,clock),buttons=el('div',{class:'video-buttons'},play,restart,el('span',{class:'video-controls-spacer'}),rate,full);controls.append(timeline,buttons);screen.append(stage,controls);root.append(text('h3',c.heading,c.rich?.heading,'heading',o.editing),screen,status,text('div',c.body,c.rich?.body,'body',o.editing));
 const download=el('button',{type:'button',onclick:()=>invoke(async()=>{const r=await resolveMedia(c.src),a=el('a',{href:r.url,download:'video.mp4'});a.click();setTimeout(r.release,60000);}),class:'video-download','aria-label':'Скачать видео',title:'Скачать видео'},'↓');if(c.allowDownload&&type.type==='direct')buttons.insertBefore(download,rate);
 load.disabled=['empty','invalid'].includes(type.type);if(type.type==='empty')status.textContent='Добавьте MP4 или ссылку на видео';if(type.type==='invalid')status.textContent='Проверьте ссылку на видео';
 async function poll(){if(dead||busy||!api?.read)return;busy=true;try{const value=await api.read();if(!dead)sample(...value);}catch{}finally{busy=false;}}
 load.onclick=()=>invoke(async()=>{load.disabled=true;status.textContent='Подключаем видео…';stage.classList.add('is-loading');stage.replaceChildren(el('div',{class:'video-loading',role:'status'},el('span',{class:'download-spinner','aria-hidden':'true'}),' Подключаем видео…'));
  if(type.type==='direct'){const v=el('video',{playsinline:'',preload:'metadata',controlslist:c.allowDownload?'nofullscreen':'nodownload',disablepictureinpicture:'','aria-label':c.heading||'Видео'});v.addEventListener('click',toggle);v.addEventListener('play',()=>{playing=true;paint();showControls();});v.addEventListener('pause',()=>{playing=false;paint();showControls();});v.addEventListener('contextmenu',e=>{if(!c.allowDownload)e.preventDefault();});stage.replaceChildren(v);const r=await resolveMedia(c.src);if(dead){r.release();return;}release=r.release;const detachBackdrop=videoBackdrop(v,stage);v.src=r.url;api={play:()=>v.play(),pause:()=>v.pause(),seek:t=>v.currentTime=t,rate:r=>v.playbackRate=r,read:()=>[v.currentTime,v.duration,!v.paused,v.playbackRate],destroy:()=>{detachBackdrop();v.pause();v.removeAttribute('src');v.load();},fullscreen:v.webkitEnterFullscreen?()=>v.webkitEnterFullscreen():null};v.addEventListener('ended',()=>sample(v.currentTime,v.duration,false,v.playbackRate));v.addEventListener('error',()=>{status.textContent='Не удалось воспроизвести видео. Используйте MP4 с H.264 и звуком AAC.';});v.addEventListener('seeking',()=>{if(c.lockSeek&&!finished&&!o.editing&&v.currentTime>tracker.frontier+1)v.currentTime=tracker.frontier;});}
  if(type.type==='youtube'){const YT=await sdk('https://www.youtube.com/iframe_api','onYouTubeIframeAPIReady',()=>window.YT?.Player?window.YT:null);if(dead)return;const target=el('div',{id:'yt-'+crypto.randomUUID()});stage.replaceChildren(target);const p=await new Promise((resolve,reject)=>{new YT.Player(target.id,{videoId:type.id,playerVars:{playsinline:1,controls:1,rel:0,origin:location.origin},events:{onReady:e=>resolve(e.target),onError:()=>reject(Error('YouTube не разрешил воспроизведение этого видео'))}});});api={play:()=>p.playVideo(),pause:()=>p.pauseVideo(),seek:t=>p.seekTo(t,true),rate:r=>{if(!p.getAvailablePlaybackRates().includes(r))throw Error('YouTube не поддерживает эту скорость. Выберите доступную.');p.setPlaybackRate(r);},read:()=>[p.getCurrentTime(),p.getDuration(),p.getPlayerState()===1,p.getPlaybackRate()],destroy:()=>p.destroy()};for(const option of rate.options)option.disabled=!p.getAvailablePlaybackRates().includes(Number(option.value));}
  if(type.type==='kinescope'){const factory=await sdk('https://player.kinescope.io/latest/iframe.player.js','onKinescopeIframeAPIReady',()=>window.Kinescope?.IframePlayer);if(dead)return;const target=el('div',{id:'ks-'+crypto.randomUUID()});stage.replaceChildren(target);const p=await factory.create(target.id,{url:'https://kinescope.io/'+type.id,size:{width:'100%',height:'100%'},behavior:{localStorage:false,playbackRate:1},ui:{controls:true}});api={play:()=>p.play(),pause:()=>p.pause(),seek:t=>p.seekTo(t),rate:r=>p.setPlaybackRate(r),read:async()=>[await p.getCurrentTime(),await p.getDuration(),!await p.isPaused(),await p.getPlaybackRate()],destroy:()=>p.destroy()};}
  if(type.type==='rutube'){const u=new URL('https://rutube.ru/play/embed/'+type.id+'/');if(type.privateKey)u.searchParams.set('p',type.privateKey);const frame=el('iframe',{src:u.href,title:c.heading||'Rutube',allow:'autoplay; fullscreen',allowfullscreen:''});stage.replaceChildren(frame);const send=(type,data={})=>frame.contentWindow.postMessage(JSON.stringify({type,data}),'https://rutube.ru');const message=e=>{if(e.source!==frame.contentWindow||e.origin!=='https://rutube.ru')return;try{const m=typeof e.data==='string'?JSON.parse(e.data):e.data;if(m.type==='player:durationChange')duration=Number(m.data.duration);if(m.type==='player:changeState')playing=m.data.state==='playing';if(m.type==='player:currentTime')sample(m.data.time,duration,playing,1);if(m.type==='player:error')status.textContent='Rutube: '+(m.data.text||'ошибка воспроизведения');}catch{}};window.addEventListener('message',message);api={play:()=>send('player:play'),pause:()=>send('player:pause'),seek:t=>send('player:setCurrentTime',{time:t}),rate:()=>{},destroy:()=>window.removeEventListener('message',message)};rate.disabled=true;rate.title='Скорость меняется в меню плеера Rutube';}
  if(dead){api?.destroy?.();return;}if(o.editing)status.textContent='Предпросмотр в редакторе: просмотр не засчитывается.';else status.textContent=c.lockSeek&&!finished?'Перемотка откроется после первого просмотра 98% видео.':finished?'✓ Видео просмотрено':'Видео готово к просмотру. При разрешённой перемотке переход к 98% ролика засчитывает просмотр.';if(type.type==='rutube')status.textContent+=' Скорость — в меню Rutube.';stage.classList.remove('is-loading');if(restored.time>0){const resume=async()=>{const position=c.lockSeek&&!finished?Math.min(restored.time,restored.frontier||0):restored.time;await api?.seek(position);tracker.resetPosition(position);if(VIDEO_RATES.includes(restored.rate)){try{await api?.rate?.(restored.rate);rate.value=String(restored.rate);}catch{}}};const native=stage.querySelector('video');if(native&&native.readyState<1)native.addEventListener('loadedmetadata',()=>invoke(resume),{once:true});else await resume();}paint();showControls();timer=setInterval(poll,400);poll();
 });
 const observer=new MutationObserver(()=>{if(root.isConnected)return;dead=true;clearInterval(timer);clearTimeout(hideTimer);if(oldOverflow!==null)document.body.style.overflow=oldOverflow;document.removeEventListener('keydown',escapeExpanded);document.removeEventListener('fullscreenchange',fullscreenChanged);document.removeEventListener('webkitfullscreenchange',fullscreenChanged);api?.destroy?.();release();observer.disconnect();});queueMicrotask(()=>{if(root.isConnected)observer.observe(document.body,{childList:true,subtree:true});});paint();if(!['empty','invalid'].includes(type.type))queueMicrotask(()=>{if(root.isConnected&&!dead)load.onclick();});if(finished&&!o.editing)queueMicrotask(()=>{if(root.isConnected)o.onVisit?.(0);});return root;
}
