/* Original anime wallpaper and decorative-image recovery.
 * Healthy original URLs are preserved; never replace actual article illustrations.
 * External failures have a finite retry budget and a same-origin emergency fallback.
 */
(() => {
  'use strict';
  if(window.__rxWallpaperEnhance)return;
  window.__rxWallpaperEnhance=true;
  const root=document.documentElement;
  const states=new WeakMap(), backgroundStates=new WeakMap(), probes=new Map();
  const localCover='/image/covers/code.svg',localBackground='/image/covers/night.svg';
  const original404='/img/404.jpg';
  const cacheKey='rx-last-good-anime-wallpaper';
  let busy=false,noticeTimer=0,generation=0,lastGoodBackground='';
  const token=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  const api=route=>'https://t.alcy.cc/'+route+'?_r='+token();
  const backup=()=> 'https://api.yppp.net/'+(matchMedia('(max-width:768px)').matches?'pe.php':'pc.php')+'?_r='+token();
  const asUrl=value=>{try{return new URL(value,location.href);}catch(_){return null;}};
  const isApi=value=>asUrl(value)?.hostname==='t.alcy.cc';
  const isBackup=value=>asUrl(value)?.hostname==='api.yppp.net';
  const isRemote=value=>isApi(value)||isBackup(value);
  const isDead=value=>isApi(value)&&asUrl(value)?.pathname==='/ai';
  const is404=value=>{const u=asUrl(value);return u?.origin===location.origin&&u.pathname===original404;};
  const decorative='img.post-bg, #aside-content .aside-list img, .article-sort-item-img img, .relatedPosts img, .pagination-related img';
  const isCover=img=>img instanceof HTMLImageElement&&img.matches(decorative);
  const fallbackFor=value=>asUrl(value)?.pathname==='/moe'?api('ycy'):api('moe');
  function rememberWallpaper(url){
    if(!isRemote(url)||isDead(url))return;
    lastGoodBackground=url;
    try{localStorage.setItem(cacheKey,url);}catch(_){}
  }
  function previousWallpaper(){
    if(lastGoodBackground)return lastGoodBackground;
    try{const url=localStorage.getItem(cacheKey);return isRemote(url)&&!isDead(url)?url:'';}catch(_){return '';}
  }
  function sameUrl(a,b){return asUrl(a)?.href===asUrl(b)?.href;}
  function watchCover(img,state){
    clearTimeout(state.timer);
    if(state.done)return;
    const url=img.getAttribute('src');
    state.timer=setTimeout(()=>{
      if(img.isConnected&&sameUrl(img.getAttribute('src'),url)&&(!img.complete||!img.naturalWidth))retryCover(img);
    },7000);
  }
  function retryCover(img){
    if(!isCover(img))return false;
    const src=img.getAttribute('src')||'';
    let state=states.get(img);
    if(!state){
      if(!isRemote(src)&&!is404(src))return false;
      state={step:0,done:false,timer:0,first:src};
      states.set(img,state);
    }
    if(state.done)return false;
    clearTimeout(state.timer);
    img.onerror=null;
    img.removeAttribute('srcset');
    let next;
    if(state.step===0){next=fallbackFor(state.first);}
    else if(state.step===1){next=backup();}
    else{
      // Reuse a verified artwork on this page, but do not loop if it fails later.
      const good=[...document.images].find(el=>el!==img&&isCover(el)&&el.complete&&el.naturalWidth>0&&isRemote(el.getAttribute('src')));
      if(state.step===2&&good){next=good.getAttribute('src');}
      else{next=localCover;state.done=true;}
    }
    state.step++;
    img.dataset.rxCoverRetry=state.done?'local':String(state.step);
    img.src=next;
    watchCover(img,state);
    return true;
  }
  document.addEventListener('error',event=>{if(retryCover(event.target))event.stopImmediatePropagation();},true);
  document.addEventListener('load',event=>{
    const state=states.get(event.target);if(state)clearTimeout(state.timer);
  },true);
  function scanCovers(){
    for(const img of document.images){
      if(!isCover(img))continue;
      const src=img.getAttribute('src')||'';
      if(is404(src)||isDead(src)||(img.complete&&!img.naturalWidth&&isRemote(src))){retryCover(img);continue;}
      if(isRemote(src)&&!img.complete&&!states.has(img)){
        const state={step:0,done:false,timer:0,first:src};
        states.set(img,state);watchCover(img,state);
      }
    }
  }
  const backgroundUrl=el=>getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1]||'';
  function probe(url){
    if(probes.has(url))return probes.get(url);
    const result=new Promise(resolve=>{
      const image=new Image();
      const finish=ok=>{clearTimeout(timer);image.onload=image.onerror=null;resolve(ok);};
      const timer=setTimeout(()=>finish(false),5500);
      image.onload=()=>finish(image.naturalWidth>0);
      image.onerror=()=>finish(false);
      image.src=url;
    });
    probes.set(url,result);
    if(probes.size>32)probes.delete(probes.keys().next().value);
    return result;
  }
  function applyBackground(el,url,recovery){
    backgroundStates.set(el,asUrl(url)?.href||url);
    el.style.backgroundImage='url("'+url+'")';
    el.dataset.rxBackgroundRecovery=recovery;
    if(el.id==='web_bg'&&isRemote(url))rememberWallpaper(url);
  }
  async function recoverBackground(el){
    const initial=backgroundUrl(el);
    if(!isRemote(initial)||backgroundStates.get(el)===initial)return;
    backgroundStates.set(el,initial);
    const isCurrent=()=>el.isConnected&&backgroundUrl(el)===initial;
    if(!isDead(initial)&&await probe(initial)){
      if(isCurrent()&&el.id==='web_bg')rememberWallpaper(initial);
      return;
    }
    if(!isCurrent())return;
    // Existing same-provider artwork first, then independently hosted backup.
    const candidates=[fallbackFor(initial),backup(),previousWallpaper()].filter(Boolean);
    for(const url of [...new Set(candidates)]){
      const loaded=await probe(url);
      if(!isCurrent())return;
      if(loaded){applyBackground(el,url,'recovered');return;}
    }
    const good=[...document.images].find(img=>isCover(img)&&img.complete&&img.naturalWidth>0&&isRemote(img.getAttribute('src')));
    if(!isCurrent())return;
    applyBackground(el,good?.getAttribute('src')||localBackground,good?'reuse':'local');
  }
  const bgSelector='#web_bg, #page-header.post-bg, .top-img, [style*="t.alcy.cc"], [style*="api.yppp.net"]';
  const observer=new MutationObserver(records=>{
    for(const {target} of records)if(target.matches?.(bgSelector))recoverBackground(target).catch(()=>{});
  });
  function scanBackgrounds(){
    // Observe only the actual wallpaper elements, including newly mounted PJAX content.
    observer.disconnect();
    for(const el of document.querySelectorAll(bgSelector)){
      observer.observe(el,{attributes:true,attributeFilter:['style']});
      recoverBackground(el).catch(()=>{});
    }
  }
  const controls=()=>document.querySelector('.rx-wallpaper-tools');
  const notice=(message)=>{
    const status=controls()?.querySelector('.rx-wallpaper-status');
    if(!status)return;
    clearTimeout(noticeTimer);
    status.textContent=message;
    noticeTimer=setTimeout(()=>{if(status.isConnected)status.textContent='';},2800);
  };
  const viewing=()=>root.classList.contains('rx-wallpaper-view');
  function setViewing(value) {
    root.classList.toggle('rx-wallpaper-view',value);
    const toggle=controls()?.querySelector('[data-wallpaper-action="view"]');
    if(toggle) {
      toggle.setAttribute('aria-pressed',String(value));
      toggle.querySelector('span').textContent=value?'退出欣赏':'欣赏壁纸';
    }
  }
  async function nextWallpaper(){
    if(busy)return;
    const bg=document.querySelector('#web_bg'),box=controls();
    if(!bg||!box)return;
    const button=box.querySelector('[data-wallpaper-action="next"]');
    const id=++generation;
    busy=true;button.disabled=true;
    notice('正在获取下一张壁纸…');
    const primary=api('ycy');
    for(const url of [primary,backup()]){
      const loaded=await probe(url);
      if(id!==generation)return;
      if(loaded&&bg.isConnected){
        applyBackground(bg,url,'switched');
        busy=false;button.disabled=false;
        notice('已切换壁纸');
        return;
      }
    }
    if(id!==generation)return;
    busy=false;button.disabled=false;
    notice('加载失败，保留当前壁纸');
  }
  function mount() {
    scanCovers();
    scanBackgrounds();
    const hero=document.querySelector('#page-header.full_page');
    if(!hero) {setViewing(false);return;}
    if(hero.querySelector('.rx-wallpaper-tools'))return;
    const box=document.createElement('div');
    box.className='rx-wallpaper-tools';
    box.setAttribute('role','group');
    box.setAttribute('aria-label','壁纸工具');
    box.innerHTML='<div class="rx-wallpaper-status" role="status" aria-live="polite"></div>'+
      '<button type="button" data-wallpaper-action="next" title="切换随机二次元背景"><i class="fas fa-sync-alt" aria-hidden="true"></i><span>换壁纸</span></button>'+
      '<button type="button" data-wallpaper-action="view" aria-pressed="false"><i class="fas fa-image" aria-hidden="true"></i><span>欣赏壁纸</span></button>';
    hero.append(box);
    box.addEventListener('click',event=>{
      const button=event.target.closest('[data-wallpaper-action]');
      if(!button)return;
      if(button.dataset.wallpaperAction==='next')nextWallpaper();
      else setViewing(!viewing());
    });
  }
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&viewing())setViewing(false);
  });
  document.addEventListener('pjax:send',()=>{
    setViewing(false);generation++;busy=false;clearTimeout(noticeTimer);
  });
  document.addEventListener('pjax:complete',mount);
  document.addEventListener('pjax:success',mount);
  document.addEventListener('DOMContentLoaded',mount,{once:true});
  window.addEventListener('load',mount,{once:true});
  if(document.readyState!=='loading')setTimeout(mount,0);
})();
