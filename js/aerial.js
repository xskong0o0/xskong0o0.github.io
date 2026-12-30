/* Aerial — drop photographs and films into assets/aerial/. */
(() => {
  'use strict';
  const base='assets/aerial/';
  const curated=new Map((window.AERIAL_PHOTOS||[]).map(photo=>[photo.original,photo]));
  const imageRE=/\.(jpe?g|png|webp|gif|avif)$/i;
  const videoRE=/\.(mp4|webm|m4v|mov|ogv)$/i;
  const live=location.hostname==='xskong0o0.github.io';
  const api='https://api.github.com/repos/xskong0o0/xskong0o0.github.io/git/trees/main?recursive=1';
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const action=(fn,cls='work')=>{const b=el('button',cls);b.type='button';b.addEventListener('click',fn);return b;};
  const href=p=>'./'+p.split('/').map(encodeURIComponent).join('/');
  const stem=p=>p.replace(/\.[^.]+$/,'');
  const label=p=>stem(p.split('/').pop()).replace(/_/g,' ').trim();
  const valid=p=>typeof p==='string'&&p.startsWith(base)&&!p.split('/').some(s=>!s||s.startsWith('.')||s.includes('\\'))&&(imageRE.test(p)||videoRE.test(p));
  const safePaths=list=>[...new Set((Array.isArray(list)?list:[]).filter(valid))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'}));
  async function get(url){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),9000);
    try{const r=await fetch(url,{cache:'no-store',signal:c.signal});if(!r.ok)throw new Error('HTTP '+r.status);return r;}
    finally{clearTimeout(timer);}
  }
  async function discover(){
    if(location.protocol==='file:')return [];
    try{
      const data=await(await get('./data/aerial.json')).json();
      if(Array.isArray(data))return safePaths(data);
    }catch(_){}
    if(live){
      const tree=await(await get(api)).json();
      if(!Array.isArray(tree.tree)||tree.truncated)throw new Error('Incomplete file tree');
      return safePaths(tree.tree.filter(e=>e.type==='blob').map(e=>e.path));
    }
    if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
      const dir=new URL('./assets/aerial/',location.href);
      const html=await(await get(dir.href)).text();
      const doc=new DOMParser().parseFromString(html,'text/html');
      const list=[...doc.querySelectorAll('a[href]')].map(a=>{
        try{const u=new URL(a.getAttribute('href'),dir);return u.origin===dir.origin&&u.pathname.startsWith(dir.pathname)?base+decodeURIComponent(u.pathname.slice(dir.pathname.length)):'';}
        catch(_){return '';}
      });
      return safePaths(list);
    }
    return [];
  }
  let view=null,player=null,focusBefore=null,flight=null;
  function openFilm(item){
    if(!player){
      const dialog=el('dialog','video-dialog');dialog.setAttribute('aria-label','Aerial film player');
      const bar=el('div','video-dialog-bar'),close=action(()=>dialog.close(),'text-action');close.textContent='Close';bar.append(close);
      const stage=el('div','video-dialog-stage'),video=el('video','video-player');video.controls=true;video.playsInline=true;video.preload='metadata';stage.append(video);
      const title=el('div','video-dialog-title');dialog.append(bar,stage,title);document.body.append(dialog);
      dialog.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();if(focusBefore?.isConnected)focusBefore.focus();});
      player={dialog,video,title,close};
    }
    focusBefore=document.activeElement;
    player.title.textContent=item.title;
    player.video.src=href(item.path);
    if(item.poster)player.video.poster=href(item.poster);else player.video.removeAttribute('poster');
    if(!player.dialog.open)player.dialog.showModal();
    player.video.play().catch(()=>{});
    player.close.focus();
  }
  function render(target,paths,showImages){
    if(view!==target||!target.root.isConnected)return;
    target.grid.replaceChildren();
    paths=safePaths([...paths,...curated.keys()]);
    const images=new Map(paths.filter(p=>imageRE.test(p)).map(p=>[stem(p).toLowerCase(),p]));
    const films=paths.filter(p=>videoRE.test(p)).map(path=>({path,title:label(path),poster:images.get(stem(path).toLowerCase())||''}));
    const covers=new Set(films.map(f=>f.poster).filter(Boolean));
    const photos=paths.filter(p=>imageRE.test(p)&&!covers.has(p)).map(image=>curated.get(image)||{image,title:label(image),alt:label(image),category:'aerial',date:'',note:''});
    const items=[...photos.map((item,index)=>({item,index,kind:'photo'})),...films.map(item=>({item,kind:'film'}))].sort((a,b)=>a.item.title.localeCompare(b.item.title,undefined,{numeric:true,sensitivity:'base'}));
    target.status.textContent=items.length?'':'No aerial works yet.';
    for(const entry of items){
      const {item,kind,index}=entry;
      const b=action(()=>kind==='photo'?showImages(photos,index):openFilm(item),'work reveal');
      b.setAttribute('aria-label',(kind==='photo'?'View ':'Play ')+item.title);
      if(kind==='photo'){
        const image=el('img');image.src=href(item.image);image.alt=item.alt;if(item.width&&item.height){image.width=item.width;image.height=item.height;}image.loading='lazy';image.decoding='async';b.append(image);
      }else{
        const frame=el('div','video-frame');
        if(item.poster){
          const image=el('img','video-poster');image.src=href(item.poster);image.alt='';image.loading='lazy';frame.append(image);
        }else{
          const preview=el('video','video-preview');preview.preload='metadata';preview.muted=true;preview.playsInline=true;preview.setAttribute('aria-hidden','true');preview.src=href(item.path);frame.append(preview);
          target.previews.push(preview);
        }
        const play=el('span','video-play');play.setAttribute('aria-hidden','true');frame.append(play);b.append(frame);
      }
      b.append(el('div','caption',item.title));target.grid.append(b);
    }
  }
  function unmount(){
    if(view){for(const video of view.previews){video.pause();video.removeAttribute('src');video.load();}view=null;}
    if(player?.dialog.open)player.dialog.close();
  }
  function mount(parent,showImages){
    unmount();
    const root=el('section','reveal'),grid=el('div','aerial-gallery'),status=el('p','empty','Loading…');status.setAttribute('role','status');
    root.append(grid,status);parent.append(root);
    const target={root,grid,status,previews:[]};view=target;
    if(!flight)flight=discover().finally(()=>{flight=null;});
    flight.then(paths=>render(target,paths,showImages)).catch(()=>{if(curated.size)render(target,[],showImages);else if(view===target)status.textContent='Could not load the aerial collection.';});
  }
  window.AerialIndex={mount,unmount};
})();
