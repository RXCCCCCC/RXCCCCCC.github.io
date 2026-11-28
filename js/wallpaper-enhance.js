/* Preserve the original random anime artwork; add bounded fallback and opt-in controls.
 * Independent of the old randomizer, player and Live2D implementations.
 */
(() => {
  'use strict';
  if (window.__rxWallpaperEnhance) return;
  window.__rxWallpaperEnhance = true;
  const root = document.documentElement;
  const states = new WeakMap();
  const original404 = '/img/404.jpg';
  let busy = false, noticeTimer = 0, generation = 0;
  const api = (route) => 'https://t.alcy.cc/' + route + '?_r=' +
    Math.random().toString(36).slice(2,10) + Date.now().toString(36);
  const asUrl = (value) => { try { return new URL(value,location.href); } catch (_) { return null; } };
  const isApi = (value) => asUrl(value)?.hostname === 't.alcy.cc';
  const is404 = (value) => { const u=asUrl(value); return u?.origin===location.origin && u.pathname===original404; };
  const isCover = (img) => img instanceof HTMLImageElement && img.matches('img.post-bg');
  function retryCover(img) {
    if (!isCover(img)) return false;
    const src=img.getAttribute('src') || '';
    let state=states.get(img);
    if (!state) {
      if (!isApi(src) && !is404(src)) return false;
      state={attempt:0,terminal:false,first:asUrl(src)?.pathname};
      states.set(img,state);
    }
    if (state.terminal) return false;
    if (state.attempt < 2) {
      const routes=state.first==='/moe'?['ycy','ai']:['moe','ycy'];
      img.onerror=null;
      img.removeAttribute('srcset');
      img.src=api(routes[state.attempt++]);
      img.dataset.rxCoverRetry=String(state.attempt);
      return true;
    }
    state.terminal=true;
    img.onerror=null;
    // If both original alternate endpoints fail, keep existing artwork when available.
    const good=[...document.querySelectorAll('img.post-bg')].find(el =>
      el!==img && el.complete && el.naturalWidth>0 && isApi(el.getAttribute('src')));
    img.src=good?.getAttribute('src') || original404;
    img.dataset.rxCoverRetry='fallback';
    return true;
  }
  document.addEventListener('error',event=>{
    if (retryCover(event.target)) event.stopImmediatePropagation();
  },true);
  function scanCovers() {
    document.querySelectorAll('img.post-bg').forEach(img=>{
      if (is404(img.getAttribute('src')) || (img.complete && img.naturalWidth===0 && isApi(img.getAttribute('src')))) retryCover(img);
    });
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
  function nextWallpaper() {
    if(busy)return;
    const bg=document.querySelector('#web_bg'), box=controls();
    if(!bg||!box)return;
    const button=box.querySelector('[data-wallpaper-action="next"]');
    const id=++generation, url=api('ycy');
    busy=true;
    button.disabled=true;
    notice('正在获取下一张壁纸…');
    const image=new Image();
    const finish=(ok)=>{
      clearTimeout(timer);
      image.onload=image.onerror=null;
      if(id!==generation)return;
      busy=false;
      if(button.isConnected)button.disabled=false;
      if(ok && bg.isConnected) {
        bg.style.backgroundImage='url("'+url+'")';
        notice('已切换壁纸');
      } else notice('加载失败，保留当前壁纸');
    };
    const timer=setTimeout(()=>finish(false),10000);
    image.onload=()=>finish(image.naturalWidth>0);
    image.onerror=()=>finish(false);
    image.src=url;
  }
  function mount() {
    scanCovers();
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
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
