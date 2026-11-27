/* One persistent controller for Hexo/Butterfly full loads and PJAX. */
(() => {
  if (window.__rxBlogShell) return;
  window.__rxBlogShell = true;
  const root = document.documentElement;
  const media = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const q = selector => document.querySelector(selector);
  const read = (store,key,fallback) => { try { return window[store].getItem(key) || fallback; } catch (_) { return fallback; } };
  const write = (store,key,value) => { try { window[store].setItem(key,value); } catch (_) {} };
  const chooseTheme = () => {
    const pref=read('localStorage','rx-blog-theme','system');
    return ['light','dark','system'].includes(pref) ? pref : 'system';
  };
  const wallpapers = {
    light:['/image/wallpapers/light-01.svg','/image/wallpapers/light-02.svg'],
    dark:['/image/wallpapers/dark-01.svg','/image/wallpapers/dark-02.svg']
  };
  const wallpaper = () => {
    const mode=root.dataset.theme==='dark'?'dark':'light';
    let index=Number(read('sessionStorage','rx-wallpaper-'+mode,'-1'));
    if (!Number.isInteger(index)||index<0||index>=wallpapers[mode].length) {
      index=Math.floor(Math.random()*wallpapers[mode].length);
      write('sessionStorage','rx-wallpaper-'+mode,String(index));
    }
    root.style.setProperty('--blog-wallpaper','url("'+wallpapers[mode][index]+'")');
    root.dataset.blogWallpaper=wallpapers[mode][index];
  };
  const applyTheme = () => {
    const pref=chooseTheme();
    const mode=pref==='system'?(media.matches?'dark':'light'):pref;
    if (root.dataset.theme!==mode) {
      const b=window.btf;
      const fn=b && (mode==='dark'?b.activateDarkMode:b.activateLightMode);
      if(typeof fn==='function') fn.call(b); else root.dataset.theme=mode;
      const callbacks=window.globalFn && window.globalFn.themeChange;
      if(callbacks) Object.values(callbacks).forEach(f=>{try{if(typeof f==='function')f(mode);}catch(_){}});
    }
    root.dataset.blogTheme=pref;
    const choice=q('#blog-theme-choice'); if(choice)choice.value=pref;
    wallpaper();
  };
  let quoteTimer=0, quoteGeneration=0;
  const quotes=['Explore · Learn · Create','El Psy Kongroo','保持好奇，保持热爱。','学一点，试一点。'];
  const clearQuote=()=>{clearTimeout(quoteTimer); quoteGeneration++;};
  const startQuote=()=>{
    clearQuote();
    const target=q('#page-header.full_page #subtitle');
    if(!target)return;
    const generation=quoteGeneration;
    const lines=quotes.slice();
    const cached=read('sessionStorage','rx-blog-quote','');
    if(cached&&cached!=='unavailable')lines.push(cached);
    if(!cached){
      write('sessionStorage','rx-blog-quote','unavailable');
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),2800);
      fetch('https://v1.hitokoto.cn/?c=a&c=b&c=d&c=i&c=k',{signal:controller.signal,credentials:'omit'})
        .then(r=>{if(!r.ok)throw Error('quote');return r.json();})
        .then(d=>{if(typeof d.hitokoto==='string'&&d.hitokoto.length<=120){write('sessionStorage','rx-blog-quote',d.hitokoto);if(generation===quoteGeneration)lines.push(d.hitokoto);}})
        .catch(()=>{}).finally(()=>clearTimeout(timeout));
    }
    let line=0, pos=0, deleting=false;
    function tick(){
      if(generation!==quoteGeneration||!target.isConnected)return;
      if(reduced.matches){target.textContent=lines[0];return;}
      const str=Array.from(lines[line]);
      pos+=deleting?-1:1;
      target.textContent=str.slice(0,Math.max(0,pos)).join('');
      let delay=deleting?40:74;
      if(!deleting&&pos>=str.length){deleting=true;delay=2600;}
      else if(deleting&&pos<=0){deleting=false;line=(line+1)%lines.length;delay=280;}
      quoteTimer=setTimeout(tick,delay);
    }
    if(reduced.matches)target.textContent=lines[0]; else tick();
  };
  const focus = enabled => {
    root.classList.toggle('blog-focus',enabled);
    const button=q('#blog-focus-toggle');
    if(button){button.setAttribute('aria-pressed',String(enabled));button.lastChild.textContent=enabled?' 退出专注':' 专注阅读';}
  };
  let scheduled=false;
  const progress=()=>{
    scheduled=false;
    const bar=q('#blog-reading-progress'),article=q('#body-wrap.post #article-container');
    if(!bar||!article)return;
    const bounds=article.getBoundingClientRect();
    const pct=Math.max(0,Math.min(100,(Math.max(0,-bounds.top)/Math.max(1,bounds.height-innerHeight))*100));
    const value=Number.isFinite(pct)?Math.round(pct):0;
    bar.firstElementChild.style.width=value+'%';bar.setAttribute('aria-valuenow',String(value));
  };
  const onScroll=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(progress);}};
  const mount=()=>{
    applyTheme();startQuote();focus(false);
    const article=q('#body-wrap.post #article-container');
    let bar=q('#blog-reading-progress');
    if(article&&!bar){bar=document.createElement('div');bar.id='blog-reading-progress';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','文章阅读进度');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow','0');bar.append(document.createElement('span'));document.body.append(bar);}
    if(!article&&bar)bar.remove();
    onScroll();
    root.dataset.blogReady='true';
  };
  document.addEventListener('change',e=>{if(e.target.id==='blog-theme-choice'){write('localStorage','rx-blog-theme',e.target.value);applyTheme();}});
  // Capture this dedicated control before other theme/document click handlers.
  // It must be operable after a full load and after PJAX replaces the article.
  document.addEventListener('click',e=>{
    const target=e.target;
    const button=target instanceof Element && target.closest('#blog-focus-toggle');
    if(!button)return;
    e.preventDefault();
    e.stopPropagation();
    focus(!root.classList.contains('blog-focus'));
    onScroll();
  },true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&root.classList.contains('blog-focus'))focus(false);
    if((e.key==='Enter'||e.key===' ')&&e.target.id==='scroll-down'){e.preventDefault();q('#content-inner')?.scrollIntoView({behavior:reduced.matches?'auto':'smooth'});}
  });
  media.addEventListener('change',()=>{if(chooseTheme()==='system')applyTheme();});
  reduced.addEventListener('change',startQuote);
  new MutationObserver(wallpaper).observe(root,{attributes:true,attributeFilter:['data-theme']});
  window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll,{passive:true});
  document.addEventListener('pjax:send',()=>{delete root.dataset.blogReady;clearQuote();focus(false);});
  document.addEventListener('pjax:complete',mount);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
