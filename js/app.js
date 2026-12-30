'use strict';

const COLLECTIONS = {photography:'Photography',aerial:'Aerial','paper-cutting':'Paper Cutting',mix:'Mix'};
const $ = s => document.querySelector(s);
const create = (tag, css, text) => {
  const node=document.createElement(tag);
  if(css)node.className=css;
  if(text!==undefined)node.textContent=text;
  return node;
};
const button = (text, fn, css='text-action') => {
  const b=create('button',css,text); b.type='button'; b.addEventListener('click',fn); return b;
};
const anchor = (text, href) => {const a=create('a','text-action',text);a.href=href;return a;};
const content=$('#content'), viewer=$('#viewer'), nav=[...document.querySelectorAll('.nav a')];
let catalog=[], loadState='loading', viewerItems=[], viewerIndex=0, returnFocus=null;
let wanderQueue=[], wanderLast='';

function validImage(path){
  return typeof path==='string' && /^assets\/(photography|paper-cutting|mix)\/[\s\S]+\.(?:jpe?g|png|webp|gif|avif)$/i.test(path) && !path.includes('..') && !path.includes('\\');
}
function photoFile(path,allowHEIC=false){
  if(typeof path!=='string'||!/^assets\/(?:photo-display|photo-originals|aerial)\/[\w.-]+$/i.test(path)||path.includes('..'))return '';
  return /\.jpe?g$/i.test(path)||(allowHEIC&&/\.heic$/i.test(path))?path:'';
}
function cleanCatalog(data){
  return Array.isArray(data)?data.filter(v=>v&&Object.hasOwn(COLLECTIONS,v.category)&&typeof v.id==='string'&&
    (validImage(v.image)||typeof v.note==='string'&&v.note.trim())).map(v=>({
    id:v.id, category:v.category, image:validImage(v.image)?v.image:'',
    title:typeof v.title==='string'?v.title:'', alt:typeof v.alt==='string'?v.alt:'',
    date:typeof v.date==='string'?v.date:'', note:typeof v.note==='string'?v.note:'',
    full:photoFile(v.full), original:photoFile(v.original,true),
    width:Number.isSafeInteger(v.width)&&v.width>0?v.width:0,
    height:Number.isSafeInteger(v.height)&&v.height>0?v.height:0,
    order:Number.isFinite(v.order)?v.order:9999
  })).sort((a,b)=>a.order-b.order||(b.date||'').localeCompare(a.date||'')||a.id.localeCompare(b.id)):[];
}
async function loadCatalog(){
  // GitHub Pages serves the JSON, local file previews use the generated JS mirror.
  if(location.protocol==='file:'){
    await new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src='data/catalog.js';s.onload=resolve;s.onerror=reject;document.head.append(s);
    });
    return cleanCatalog(window.SITE_CATALOG);
  }
  const response=await fetch('data/catalog.json',{cache:'no-cache'});
  if(!response.ok)throw new Error('Catalog unavailable');
  return cleanCatalog(await response.json());
}
const titleOf=item=>item.title||COLLECTIONS[item.category];
const imageURL=path=>path.split('/').map(encodeURIComponent).join('/');
function img(item,css=''){
  const node=create('img',css);node.src=imageURL(item.image);node.alt=item.alt||titleOf(item);
  if(item.width&&item.height){node.width=item.width;node.height=item.height;}
  node.loading='lazy';node.decoding='async';return node;
}
function status(text){const node=create('p','empty',text);node.setAttribute('role','status');return node;}
function route(){
  const requested=location.hash.slice(1).toLowerCase();
  const page=Object.hasOwn(COLLECTIONS,requested)||requested==='wander'||requested==='videos'?requested:'home';
  document.documentElement.dataset.page=page;
  window.HomeIntro.sync(page);
  nav.forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  window.VideoIndex.unmount();
  window.AerialIndex.unmount();
  content.replaceChildren();
  if(page==='home')return;
  if(page==='mix'){renderMix();return;}
  if(page==='videos'){window.VideoIndex.mount(content);return;}
  if(page==='aerial'){window.AerialIndex.mount(content,openViewer);return;}
  if(loadState==='loading'){content.append(status('Loading…'));return;}
  if(loadState==='error'){content.append(status('Could not load the collection.'));return;}
  if(page==='photography'||page==='paper-cutting')renderGallery(page);
  else {
    const before=window.MixIndex.getPages().map(p=>p.path).join('|');
    window.MixIndex.refresh().then(pages=>{if(pages.map(p=>p.path).join('|')!==before)wanderQueue=[];});
    renderWander();
  }
}
// BEGIN curated photography gallery
function renderPhotography(items){
  const series=[
    {name:'Form & Space',start:100,end:200,css:''},
    {name:'After Dark',start:200,end:300,css:' photo-series--paired'},
    {name:'Small Wonders',start:300,end:400,css:''},
    {name:'Water & Horizons',start:400,end:500,css:' photo-series--paired'},
    {name:'Paper & Still Life',start:500,end:600,css:''},
    {name:'Open Skies',start:600,end:700,css:' photo-series--paired'}
  ];
  const others=items.filter(i=>!series.some(s=>i.order>=s.start&&i.order<s.end));
  const groups=series.map(s=>({...s,items:items.filter(i=>i.order>=s.start&&i.order<s.end)}));
  if(others.length)groups.push({name:'More photographs',css:'',items:others});
  groups.forEach((g,gi)=>{
    if(!g.items.length)return;
    const section=create('section','photo-series'+g.css);
    const heading=create('h2','photo-series-title',g.name);
    heading.id='photo-series-'+gi;
    section.setAttribute('aria-labelledby',heading.id);
    section.append(heading);
    const grid=create('div','gallery photo-series-grid');
    g.items.forEach((item,index)=>{
      const work=button('',()=>openViewer(items,items.indexOf(item)),'work reveal');
      work.setAttribute('aria-label','View '+(item.title||item.alt||titleOf(item)));
      work.style.animationDelay=Math.min(index,6)*35+'ms';
      work.append(img(item));
      if(item.title||item.date){
        const caption=create('div','caption');
        caption.append(create('span','',item.title));
        if(item.date)caption.append(create('time','',item.date));
        work.append(caption);
      }
      grid.append(work);
    });
    section.append(grid);content.append(section);
  });
}
// END curated photography gallery
// BEGIN curated paper cutting gallery
function renderPaperCutting(items){
  const series=[
    {name:'Floral & Botanical',start:100,end:200},
    {name:'Geometric & Radial',start:200,end:300},
    {name:'Fourfold & Modular',start:300,end:400},
    {name:'Hearts & Motifs',start:400,end:500}
  ];
  const groups=series.map(s=>({...s,items:items.filter(i=>i.order>=s.start&&i.order<s.end)}));
  const others=items.filter(i=>!series.some(s=>i.order>=s.start&&i.order<s.end));
  if(others.length)groups.push({name:'More paper cuttings',items:others});
  groups.forEach((g,gi)=>{
    if(!g.items.length)return;
    const section=create('section','paper-series');
    const heading=create('h2','paper-series-title',g.name);
    heading.id='paper-series-'+gi;
    section.setAttribute('aria-labelledby',heading.id);
    section.append(heading);
    const grid=create('div','paper-gallery');
    g.items.forEach((item,index)=>{
      const work=button('',()=>openViewer(items,items.indexOf(item)),'work reveal');
      work.setAttribute('aria-label','View '+(item.title||item.alt||titleOf(item)));
      work.style.animationDelay=Math.min(index,7)*35+'ms';
      const frame=create('div','art-space');frame.append(img(item));work.append(frame);
      if(item.title||item.date){
        const cap=create('div','caption');cap.append(create('span','',item.title));
        if(item.date)cap.append(create('time','',item.date));
        work.append(cap);
      }
      grid.append(work);
    });
    section.append(grid);content.append(section);
  });
}
// END curated paper cutting gallery
function renderGallery(page){
  const items=catalog.filter(i=>i.category===page&&i.image);
  if(!items.length){content.append(status(page==='photography'?'No photographs yet.':'No paper cuttings yet.'));return;}
  if(page==='photography'){renderPhotography(items);return;}
  renderPaperCutting(items);
}
function renderMix(){window.MixIndex.mount(content);}
function allWanderItems(){
  return [...catalog.filter(item=>item.category!=='mix'),...window.MixIndex.getPages().map(page=>({
    id:'page:'+page.path,category:'mix',title:page.title,note:page.description,image:'',page:page.path
  }))];
}
function randomOrder(items){
  const result=[...items];
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
function nextWander(){
  if(!wanderQueue.length){
    wanderQueue=randomOrder(allWanderItems());
    if(wanderQueue.length>1&&wanderQueue[0].id===wanderLast)[wanderQueue[0],wanderQueue[1]]=[wanderQueue[1],wanderQueue[0]];
  }
  const item=wanderQueue.shift();if(item)wanderLast=item.id;return item;
}
function renderWander(){
  const item=nextWander();
  if(!item){content.append(status('Nothing to discover yet.'));return;}
  const section=create('section','wander reveal');
  if(item.image){const b=button('',()=>openViewer([item],0));b.setAttribute('aria-label','View '+titleOf(item));b.append(img(item,'wander-image'));section.append(b);}
  if(item.title)section.append(create('h2','wander-title',item.title));
  if(item.note)section.append(create('p','wander-copy',item.note));
  const actions=create('div','wander-actions');if(item.page)actions.append(anchor('Open page ↗',window.MixIndex.href(item.page)));actions.append(anchor(COLLECTIONS[item.category],'#'+item.category));
  if(allWanderItems().length>1)actions.append(button('Another →',()=>{content.replaceChildren();renderWander();}));
  section.append(actions);content.append(section);
}
function openViewer(items,index){
  viewerItems=items;viewerIndex=index;returnFocus=document.activeElement;paintViewer();
  if(typeof viewer.showModal==='function')viewer.showModal();else viewer.setAttribute('open','');
  $('#viewer-close').focus();
}
function paintViewer(){
  const item=viewerItems[viewerIndex];if(!item)return;
  $('#viewer-zoom').classList.remove('is-zoomed');$('#viewer-zoom').setAttribute('aria-label','Zoom image');
  const image=$('#viewer-image');image.src=imageURL(item.full||item.image);image.alt=item.alt||titleOf(item);
  const c=$('#viewer-caption');c.replaceChildren();
  if(item.title)c.append(create('div','',item.title));if(item.date||item.note)c.append(create('p','',[item.date,item.note].filter(Boolean).join('\n')));
  const stage=$('.viewer-stage');
  stage.scrollTo(0,0);
  if(item.original){
    const details=create('div','photo-details');
    const format=item.original.split('.').pop().toUpperCase().replace('JPG','JPEG');
    const link=anchor('Download original · '+format,imageURL(item.original));
    link.download=item.original.split('/').pop();
    details.append(create('span','',item.width+' × '+item.height+' px'),button('100%',toggleZoom),link);
    c.append(details);
  }
  $('#viewer-prev').hidden=viewerItems.length<2;$('#viewer-next').hidden=viewerItems.length<2;
  viewer.scrollTop=0;
}
function step(n){if(viewerItems.length>1){viewerIndex=(viewerIndex+n+viewerItems.length)%viewerItems.length;paintViewer();}}
function closeViewer(){if(typeof viewer.close==='function')viewer.close();else viewer.removeAttribute('open');if(returnFocus&&returnFocus.isConnected)returnFocus.focus();}
$('#viewer-close').addEventListener('click',closeViewer);
$('#viewer-prev').addEventListener('click',()=>step(-1));
$('#viewer-next').addEventListener('click',()=>step(1));
function toggleZoom(event){
  const b=$('#viewer-zoom'),image=$('#viewer-image'),stage=$('.viewer-stage');
  const box=image.getBoundingClientRect();
  const pointed=event.currentTarget===b&&event.detail>0&&box.width>0&&box.height>0;
  const x=pointed?(event.clientX-box.left)/box.width:.5;
  const y=pointed?(event.clientY-box.top)/box.height:.5;
  const zoom=b.classList.toggle('is-zoomed');
  b.setAttribute('aria-label',zoom?'Fit image to screen':'Zoom image');
  const control=$('#viewer-caption .photo-details button');
  if(control)control.textContent=zoom?'Fit to screen':'100%';
  if(zoom){
    stage.scrollLeft=image.clientWidth*x-stage.clientWidth/2;
    stage.scrollTop=image.clientHeight*y-stage.clientHeight/2;
  }else stage.scrollTo(0,0);
}
$('#viewer-zoom').addEventListener('click',toggleZoom);
viewer.addEventListener('close',()=>{if(returnFocus&&returnFocus.isConnected)returnFocus.focus();});
document.addEventListener('keydown',e=>{if(viewer.open&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}});
window.addEventListener('hashchange',()=>{if(viewer.open)closeViewer();route();});
route();
loadCatalog().then(items=>{catalog=items;loadState='ready';if(!['#mix','#videos','#aerial'].includes(location.hash))route();}).catch(error=>{console.error(error);loadState='error';if(!['#mix','#videos','#aerial'].includes(location.hash))route();});
