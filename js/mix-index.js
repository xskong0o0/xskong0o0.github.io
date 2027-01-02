/* Mix: an independently maintained index of HTML pages. */
(() => {
  'use strict';
  const live = location.hostname === 'xskong0o0.github.io';
  const repo = 'https://api.github.com/repos/xskong0o0/xskong0o0.github.io';
  const branch = 'main';
  const cacheKey = 'xskong-mix-index-v2';
  const valid = path => typeof path==='string' && path.startsWith('mix/') &&
    /\.html?$/i.test(path) && !path.split('/').some(part=>!part||part.startsWith('.')||part.includes('\\'));
  const href = path => './'+path.split('/').map(encodeURIComponent).join('/');
  const titleFromPath = path => path.split('/').pop().replace(/\.html?$/i,'').replace(/[_-]+/g,' ');
  const dateOK = value => typeof value==='string' && /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value) && Number.isFinite(Date.parse(value));
  const tags = values => [...new Map((Array.isArray(values)?values:[]).filter(v=>typeof v==='string'&&v.trim()).map(v=>[v.trim().toLowerCase(),v.trim()])).values()];
  const datedFilename = path => {
    const name=path.split('/').pop(), match=name.match(/^(\d{4})[-_](\d{2})[-_](\d{2})(?:[-_ .]|$)/)||name.match(/^(\d{2})(\d{2})(\d{2})(?:[-_ .]|$)/);
    if(!match)return '';
    const value=(match[1].length===2?'20':'')+match[1]+'-'+match[2]+'-'+match[3];
    return dateOK(value)?value:'';
  };
  function clean(value){
    if(!value||!valid(value.path))return null;
    return {
      path:value.path,
      title:typeof value.title==='string'&&value.title.trim()?value.title.trim():titleFromPath(value.path),
      description:typeof value.description==='string'?value.description.trim():'',
      categories:tags(value.categories),
      date:dateOK(value.date)?value.date:datedFilename(value.path),
      sha:typeof value.sha==='string'?value.sha:''
    };
  }
  function cleanPages(values){
    const map=new Map();
    if(Array.isArray(values))for(const value of values){const page=clean(value);if(page)map.set(page.path,page);}
    return [...map.values()].sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0)||a.title.localeCompare(b.title)||a.path.localeCompare(b.path));
  }
  const create=(name,css,text)=>{const n=document.createElement(name);if(css)n.className=css;if(text!==undefined)n.textContent=text;return n;};
  let pages=[],loading=false,failed=false,flight=null,lastRefresh=0,view=null,activeTag='All',query='';
  // The private tag governs discovery, not file access.
  const isPrivate=page=>page.categories.some(c=>c.toLowerCase()==='private');
  // Other views (including Wander) only receive public pages.
  const getPages=()=>pages.filter(page=>!isPrivate(page));
  let privateVisible=false, cornerTaps=[];
  const resetPrivate=()=>{
    privateVisible=false;cornerTaps=[];
    view?.privateSwitch.setAttribute('aria-pressed','false');
  };
  document.addEventListener('click',event=>{
    if(!view?.root.isConnected)return;
    if(event.target!==view.privateSwitch){cornerTaps=[];return;}
    const now=performance.now();
    cornerTaps=cornerTaps.filter(time=>now-time<=1200);
    cornerTaps.push(now);
    if(cornerTaps.length===3){
      cornerTaps=[];
      privateVisible=!privateVisible;
      // Reveal the complete list rather than leaving a search/tag filter in the way.
      activeTag='All';query='';view.search.value='';
      view.privateSwitch.setAttribute('aria-pressed',String(privateVisible));
      render();
    }
  });
  function fromCache(){try{return cleanPages(JSON.parse(localStorage.getItem(cacheKey)||'[]'));}catch(_){return [];}}
  function storeCache(){if(live)try{localStorage.setItem(cacheKey,JSON.stringify(pages));}catch(_){}}
  function render(){
    if(!view||!view.root.isConnected)return;
    const {filter,list,status,empty}=view;
    const available=privateVisible?pages:getPages();
    const categoryMap=new Map();
    available.forEach(page=>page.categories.forEach(c=>{if(c.toLowerCase()!=='all'&&!categoryMap.has(c.toLowerCase()))categoryMap.set(c.toLowerCase(),c);}));
    const choices=['All',...[...categoryMap.values()].sort((a,b)=>a.localeCompare(b))];
    if(!choices.some(c=>c.toLowerCase()===activeTag.toLowerCase()))activeTag='All';
    filter.replaceChildren();
    choices.forEach(c=>{
      const b=create('button','mix-filter',c);b.type='button';b.setAttribute('aria-pressed',String(c.toLowerCase()===activeTag.toLowerCase()));
      b.addEventListener('click',()=>{activeTag=c;render();[...filter.children].find(n=>n.textContent===c)?.focus();});
      filter.append(b);
    });
    const q=query.toLowerCase().trim();
    const seen=new Map();available.forEach(page=>seen.set(page.title,(seen.get(page.title)||0)+1));
    const visible=available.filter(page=>(activeTag==='All'||page.categories.some(c=>c.toLowerCase()===activeTag.toLowerCase()))&&
      (!q||[page.title,page.path,page.description,page.date,page.date.slice(2,10).replace(/-/g,''),...page.categories].join(' ').toLowerCase().includes(q)));
    list.replaceChildren();
    for(const page of visible){
      const li=create('li','mix-page'),a=create('a','mix-page-link');a.href=href(page.path);
      const time=create('time','mix-date',page.date?page.date.slice(2,10).replace(/-/g,''):'—');
      if(page.date){time.dateTime=page.date;time.title=page.date;}
      if(page.date.includes('T')){const clock=create('span','mix-clock',page.date.slice(11,19).replace(/:/g,''));time.append(clock);}
      const title=create('span','mix-page-title',seen.get(page.title)>1?page.title+' — '+page.path.slice(4):page.title);
      if(page.description)title.title=page.description;
      const arrow=create('span','mix-arrow','↗');arrow.setAttribute('aria-hidden','true');
      a.append(time,title,arrow);li.append(a);list.append(li);
    }
    const filtered=!!q||activeTag!=='All';
    status.textContent=(filtered?visible.length+' / '+available.length:available.length+' '+(available.length===1?'page':'pages'))+(loading?' · Updating…':failed?' · Update unavailable':'');
    empty.hidden=visible.length>0||loading;
    empty.textContent=available.length?'No matching pages.':failed?'Could not update the page index.':'No pages yet.';
  }
  function mount(parent){
    resetPrivate();
    const root=create('section','mix-index reveal'),filter=create('div','mix-filters');filter.setAttribute('role','group');filter.setAttribute('aria-label','Filter Mix pages');
    const tools=create('div','mix-tools'),search=create('input','mix-search');
    search.type='search';search.placeholder='Search pages…';search.setAttribute('aria-label','Search Mix pages');search.autocomplete='off';search.value=query;
    const status=create('span','mix-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const list=create('ul','mix-page-list'),empty=create('p','mix-empty');empty.hidden=true;
    const privateSwitch=create('button','mix-private-switch');
    privateSwitch.type='button';
    privateSwitch.setAttribute('aria-label','Tap three times to toggle private Mix pages');
    privateSwitch.setAttribute('aria-pressed','false');
    privateSwitch.tabIndex=-1;
    tools.append(search,status);root.append(filter,tools,list,empty);parent.append(root,privateSwitch);
    view={root,filter,list,status,empty,search,privateSwitch};
    search.addEventListener('input',()=>{query=search.value;render();});
    render();refresh();
  }
  async function request(url,options={}){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
    try{
      const response=await fetch(url,{cache:'no-store',...options,signal:controller.signal});
      if(!response.ok)throw Object.assign(new Error('HTTP '+response.status),{status:response.status});
      return response;
    }finally{clearTimeout(timer);}
  }
  async function readManifest(){
    if(location.protocol==='file:'){
      if(!window.MIX_PAGES)await new Promise((resolve,reject)=>{
        const script=create('script');script.src='mix/pages.js';script.onload=resolve;script.onerror=reject;document.head.append(script);
      });
      return cleanPages(window.MIX_PAGES);
    }
    return cleanPages(await (await request('./mix/pages.json')).json());
  }
  async function firstDate(path){
    try{
      const url=repo+'/commits?sha='+encodeURIComponent(branch)+'&path='+encodeURIComponent(path)+'&per_page=1';
      let response=await request(url),data=await response.json();
      const last=(response.headers.get('Link')||'').split(',').map(s=>s.match(/<([^>]+)>;\s*rel="last"/)).find(Boolean);
      if(last){
        const next=new URL(last[1]);
        if(next.origin==='https://api.github.com'&&/^\/(?:repos\/[^/]+\/[^/]+|repositories\/\d+)\/commits$/.test(next.pathname))data=await(await request(next.href)).json();
      }
      const date=Array.isArray(data)?data.at(-1)?.commit?.committer?.date:null;
      return dateOK(date)?date:'';
    }catch(_){return '';}
  }
  async function readPage(entry,old){
    const response=await request(href(entry.path)+'?v='+encodeURIComponent(entry.sha));
    // HTML is parsed inertly; scripts on individual pages are not executed here.
    const data=new Uint8Array(await response.arrayBuffer());
    if(entry.sha&&globalThis.crypto?.subtle){
      const prefix=new TextEncoder().encode('blob '+data.byteLength+'\0');
      const blob=new Uint8Array(prefix.length+data.length);
      blob.set(prefix);blob.set(data,prefix.length);
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-1',blob));
      const sha=[...digest].map(b=>b.toString(16).padStart(2,'0')).join('');
      if(sha!==entry.sha)throw new Error('Page deployment is not current');
    }
    const doc=new DOMParser().parseFromString(new TextDecoder().decode(data),'text/html');
    const metas=[...doc.head.querySelectorAll('meta[name]')];
    const valueOf=names=>metas.find(m=>names.includes(m.name.toLowerCase()))?.content?.trim()||'';
    const cats=metas.filter(m=>['tags','tag','category','categories'].includes(m.name.toLowerCase())).flatMap(m=>m.content.split(/[,;|]/));
    let date=valueOf(['date','created','createdat','published','publish-date']);
    if(!dateOK(date))date=datedFilename(entry.path)||old?.date||await firstDate(entry.path);
    return clean({path:entry.path,sha:entry.sha,title:doc.querySelector('title')?.textContent?.trim(),description:valueOf(['description']),categories:cats,date});
  }
  async function pool(items,fn,limit=4){
    const result=[];
    for(let i=0;i<items.length;i+=limit)result.push(...await Promise.all(items.slice(i,i+limit).map(fn)));
    return result.filter(Boolean);
  }
  async function runRefresh(){
    loading=true;failed=false;render();
    const remembered=new Map([...fromCache(),...pages].map(page=>[page.path,page]));
    let manifest=[];
    try{
      manifest=await readManifest();
      if(!live){pages=manifest;render();}
    }catch(_){failed=true;}
    if(live){
      try{
        const tree=await(await request(repo+'/git/trees/'+encodeURIComponent(branch)+'?recursive=1')).json();
        if(!Array.isArray(tree.tree)||tree.truncated)throw new Error('Incomplete file tree');
        const entries=tree.tree.filter(e=>e.type==='blob'&&typeof e.sha==='string'&&valid(e.path));
        const known=new Map([...remembered,...manifest.map(p=>[p.path,p])]);
        let pending=false;
        const next=await pool(entries,async entry=>{
          const old=known.get(entry.path);
          if(old?.sha===entry.sha){
            const previous=remembered.get(entry.path);
            if(!old.date)old.date=previous?.date||await firstDate(entry.path);
            return old;
          }
          try{return await readPage(entry,old);}
          catch(_){pending=true;return null;}
        });
        pages=cleanPages(next);failed=pending;storeCache();
      }catch(_){
        // When the GitHub API is unavailable, inspect the deployed pages in the
        // fallback index again so a newly added private tag is still respected.
        failed=true;
        const fallback=await pool(manifest,async old=>{
          try{return await readPage({path:old.path,sha:''},old);}
          catch(_){return null;}
        });
        pages=cleanPages(fallback);
      }
    }
    loading=false;lastRefresh=Date.now();render();return getPages();
  }
  function refresh(force=false){
    if(flight)return flight;
    if(!force&&lastRefresh&&Date.now()-lastRefresh<60000)return Promise.resolve(getPages());
    flight=runRefresh().catch(()=>{loading=false;failed=true;render();return getPages();}).finally(()=>{flight=null;});
    return flight;
  }
  window.MixIndex={mount,refresh,getPages,href};
  window.addEventListener('pageshow',event=>{if(event.persisted&&view?.root.isConnected){resetPrivate();render();refresh(true);}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view?.root.isConnected)refresh();});
})();
