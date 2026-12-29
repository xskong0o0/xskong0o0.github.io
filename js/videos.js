/* Videos — drop files into assets/videos/; the public catalogue discovers them automatically. */
(() => {
  'use strict';
  const base='assets/videos/';
  const repo='https://api.github.com/repos/xskong0o0/xskong0o0.github.io';
  const live=location.hostname==='xskong0o0.github.io';
  const cacheKey='xskong-video-paths-v1';
  const seed=[base+'One Sheet - 2027.mp4',base+'One Sheet - 2027.webp'];
  const videoRE=/\.(mp4|webm|m4v|mov|ogv)$/i, imageRE=/\.(webp|jpg|jpeg|png|avif)$/i;
  const valid=p=>typeof p==='string'&&p.startsWith(base)&&!p.split('/').some(s=>!s||s.startsWith('.')||s.includes('\\'))&&(videoRE.test(p)||imageRE.test(p));
  const href=p=>'./'+p.split('/').map(encodeURIComponent).join('/');
  const stem=p=>p.replace(/\.[^.]+$/,'');
  const label=p=>stem(p.split('/').pop()).replace(/_/g,' ').trim();
  const sort=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const action=(text,fn,cls='text-action')=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;};
  const time=s=>Number.isFinite(s)&&s>0?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'';
  const safePaths=values=>[...new Set((Array.isArray(values)?values:[]).filter(valid))];
  const stored=()=>{try{return safePaths(JSON.parse(localStorage.getItem(cacheKey)||'[]'));}catch(_){return [];}};
  let paths=live&&stored().length?stored():seed.slice(), view=null, flight=null, last=0, failed=false;
  let observer=null, cards=[], player=null, activeIndex=0, playingItems=[], focusBefore=null;
  function itemsFrom(list){
    const covers=new Map();
    for(const p of list.filter(p=>imageRE.test(p)))covers.set(stem(p).toLowerCase(),p);
    return list.filter(p=>videoRE.test(p)).map(path=>({path,title:label(path),poster:covers.get(stem(path).toLowerCase())||''}))
      .sort((a,b)=>sort.compare(a.title,b.title)||sort.compare(a.path,b.path));
  }
  async function get(url){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
    try{const r=await fetch(url,{cache:'no-store',signal:controller.signal});if(!r.ok)throw new Error('HTTP '+r.status);return r;}
    finally{clearTimeout(timer);}
  }
  async function discover(){
    if(location.protocol==='file:')return seed;
    // GitHub Pages/Jekyll generates this from its actual file tree at deployment.
    try{
      const data=await(await get('./data/videos.json')).json();
      if(Array.isArray(data))return safePaths(data);
    }catch(_){}
    // Same discovery pattern as Mix. Works even if the repository disables Jekyll.
    if(live){
      const tree=await(await get(repo+'/git/trees/main?recursive=1')).json();
      if(!Array.isArray(tree.tree)||tree.truncated)throw new Error('Incomplete file tree');
      return safePaths(tree.tree.filter(e=>e.type==='blob').map(e=>e.path));
    }
    // Standard local HTTP servers with directory listings can discover newly added files too.
    if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
      const dir=new URL('./assets/videos/',location.href);
      const html=await(await get(dir.href)).text();
      const doc=new DOMParser().parseFromString(html,'text/html');
      const list=[...doc.querySelectorAll('a[href]')].map(a=>{
        try{const u=new URL(a.getAttribute('href'),dir);if(u.origin!==dir.origin||!u.pathname.startsWith(dir.pathname))return '';return base+decodeURIComponent(u.pathname.slice(dir.pathname.length));}catch(_){return '';}
      });
      return safePaths(list);
    }
    return seed;
  }
  function cleanCards(){
    observer?.disconnect();observer=null;
    for(const c of cards){c.video.pause();c.video.removeAttribute('src');c.video.load();}
    cards=[];
  }
  function refresh(force=false){
    if(flight)return flight;
    if(!force&&last&&Date.now()-last<30000)return Promise.resolve(paths);
    flight=discover().then(next=>{
      const changed=paths.slice().sort().join('\n')!==next.slice().sort().join('\n');
      paths=next;failed=false;last=Date.now();
      if(live)try{localStorage.setItem(cacheKey,JSON.stringify(next));}catch(_){}
      if(changed)render();
      else if(view?.status)view.status.textContent='';
      return paths;
    }).catch(()=>{
      failed=true;last=Date.now();
      if(view?.status)view.status.textContent='Video list could not be refreshed. Showing the saved collection.';
      return paths;
    }).finally(()=>{flight=null;});
    return flight;
  }
  function mount(parent){
    unmount();
    const root=el('section','video-collection reveal'),grid=el('div','video-grid'),status=el('p','video-status');
    status.setAttribute('role','status');root.append(grid,status);parent.append(root);view={root,grid,status};
    render();refresh();
  }
  function unmount(){
    cleanCards();view=null;
    if(player?.dialog.open)closePlayer();
  }
  function startPreview(card){
    if(!card.hover||card.failed||!card.ready||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    for(const other of cards)if(other!==card){other.hover=false;stopPreview(other);}
    card.video.muted=true;
    card.video.play().catch(()=>{});
  }
  function stopPreview(card){
    card.video.pause();
    if(card.ready&&Number.isFinite(card.previewAt))try{card.video.currentTime=card.previewAt;}catch(_){}
    if(card.item.poster)card.frame.classList.remove('has-motion');
  }
  function makeCard(item,index,items){
    const work=action('',()=>openPlayer(items,index),'video-work');
    work.setAttribute('aria-label','Play '+item.title);
    const frame=el('div','video-frame');
    const video=el('video','video-preview');
    video.preload='none';video.muted=true;video.playsInline=true;video.disablePictureInPicture=true;
    video.setAttribute('aria-hidden','true');video.tabIndex=-1;
    frame.append(video);
    if(item.poster){const poster=el('img','video-poster');poster.src=href(item.poster);poster.alt='';poster.loading='lazy';poster.decoding='async';frame.append(poster);}
    const play=el('span','video-play');play.setAttribute('aria-hidden','true');frame.append(play);
    const info=el('div','video-info'),title=el('span','video-title',item.title),duration=el('span','video-duration');
    info.append(title,duration);work.append(frame,info);
    const card={video,frame,item,ready:false,failed:false,hover:false,previewAt:0,loaded:false};
    cards.push(card);
    function load(){
      if(card.loaded)return;card.loaded=true;video.preload='metadata';video.src=href(item.path);
      video.load();
    }
    video.addEventListener('loadedmetadata',()=>{
      duration.textContent=time(video.duration);
      card.previewAt=Number.isFinite(video.duration)?Math.min(Math.max(0,video.duration*.28),Math.max(0,video.duration-1)):0;
      try{video.currentTime=card.previewAt;}catch(_){}
      card.ready=true;
      if(card.hover)startPreview(card);
    });
    video.addEventListener('playing',()=>frame.classList.add('has-motion'));
    video.addEventListener('seeked',()=>{if(!item.poster)frame.classList.add('has-motion');});
    video.addEventListener('loadeddata',()=>{if(!item.poster&&card.previewAt===0)frame.classList.add('has-motion');});
    video.addEventListener('timeupdate',()=>{if(card.hover&&!video.paused&&video.currentTime>=card.previewAt+7)stopPreview(card);});
    video.addEventListener('error',()=>{card.failed=true;frame.classList.add('preview-unavailable');duration.textContent='';});
    // A single visible video is warmed for the cover and duration, never autoplayed with sound.
    work.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||!matchMedia('(hover: hover)').matches)return;card.hover=true;load();startPreview(card);});
    work.addEventListener('pointerleave',()=>{card.hover=false;stopPreview(card);});
    card.load=load;
    return {work,card};
  }
  function render(){
    if(!view?.root.isConnected)return;
    cleanCards();const items=itemsFrom(paths);view.grid.replaceChildren();
    view.grid.classList.toggle('video-grid--single',items.length===1);
    view.status.textContent=items.length?(failed?'Video list could not be refreshed. Showing the saved collection.':''):'No videos yet.';
    if('IntersectionObserver' in window)observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        const c=cards.find(c=>c.frame===entry.target);c?.load();observer?.unobserve(entry.target);
      }
    },{rootMargin:'120px'});
    items.forEach((item,index)=>{
      const {work,card}=makeCard(item,index,items);view.grid.append(work);
      if(observer)observer.observe(card.frame);else if(index<2)card.load();
    });
  }
  function initPlayer(){
    if(player)return player;
    const dialog=el('dialog','video-dialog');dialog.setAttribute('aria-label','Video player');
    const bar=el('div','video-dialog-bar');
    const close=action('Close',closePlayer),arrows=el('div','viewer-arrows');
    const prev=action('←',()=>stepPlayer(-1),'arrow'),next=action('→',()=>stepPlayer(1),'arrow');
    prev.setAttribute('aria-label','Previous video');next.setAttribute('aria-label','Next video');
    arrows.append(prev,next);bar.append(close,arrows);
    const stage=el('div','video-dialog-stage'),video=el('video','video-player');
    video.controls=true;video.playsInline=true;video.preload='metadata';stage.append(video);
    const title=el('div','video-dialog-title');dialog.append(bar,stage,title);document.body.append(dialog);
    dialog.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();focusBefore?.isConnected&&focusBefore.focus();});
    player={dialog,video,title,prev,next,close};return player;
  }
  function paintPlayer(autoplay=true){
    const item=playingItems[activeIndex];if(!item)return;
    player.video.pause();player.video.src=href(item.path);
    if(item.poster)player.video.poster=href(item.poster);else player.video.removeAttribute('poster');
    player.video.muted=false;player.title.textContent=item.title;
    player.prev.hidden=player.next.hidden=playingItems.length<2;
    if(autoplay)player.video.play().catch(()=>{});
  }
  function openPlayer(items,index){
    for(const card of cards){card.hover=false;stopPreview(card);}
    initPlayer();focusBefore=document.activeElement;playingItems=items;activeIndex=index;
    if(!player.dialog.open)player.dialog.showModal();
    paintPlayer();player.close.focus();
  }
  function stepPlayer(step){
    activeIndex=(activeIndex+step+playingItems.length)%playingItems.length;paintPlayer();
  }
  function closePlayer(){if(player?.dialog.open)player.dialog.close();}
  window.VideoIndex={mount,unmount,refresh};
  window.addEventListener('pageshow',e=>{if(e.persisted&&view?.root.isConnected)refresh(true);});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){for(const c of cards){c.hover=false;stopPreview(c);}}
    else if(view?.root.isConnected)refresh();
  });
})();
