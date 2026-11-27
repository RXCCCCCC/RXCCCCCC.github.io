/* Lightweight effects and controls. Preserve APlayer's own controls and audio state. */
(() => {
  if(window.__rxBlogWidgets)return;
  window.__rxBlogWidgets=true;
  const root=document.documentElement;
  const mobile=matchMedia('(max-width: 768px)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const q=s=>document.querySelector(s);
  function controls(){
    if(!q('#blog-widget-controls')){
      const wrap=document.createElement('div');
      wrap.id='blog-widget-controls';
      wrap.setAttribute('role','group');wrap.setAttribute('aria-label','浮动组件');
      wrap.innerHTML='<button type="button" data-widget="model" aria-label="切换看板娘" aria-pressed="true"><i class="fas fa-user" aria-hidden="true"></i> 看板娘</button><button type="button" data-widget="music" aria-label="切换音乐播放器" aria-pressed="false"><i class="fas fa-music" aria-hidden="true"></i> 音乐</button>';
      document.body.append(wrap);
    }
    if(!root.dataset.blogModel)root.dataset.blogModel=mobile.matches?'compact':'open';
    if(!root.dataset.blogMusic)root.dataset.blogMusic=mobile.matches?'hidden':'open';
    q('#blog-widget-controls [data-widget="model"]').setAttribute('aria-pressed',String(root.dataset.blogModel!=='hidden'));
    q('#blog-widget-controls [data-widget="music"]').setAttribute('aria-pressed',String(root.dataset.blogMusic==='open'));
  }
  function particles(){
    if(reduced.matches){q('#blog-particles')?.remove();return;}
    if(q('#blog-particles'))return;
    const layer=document.createElement('div');layer.id='blog-particles';layer.setAttribute('aria-hidden','true');
    for(let i=0;i<14;i++){
      const dot=document.createElement('span');dot.className='blog-particle';
      dot.style.setProperty('--x',Math.random()*100+'%');
      dot.style.setProperty('--y',Math.random()*100+'%');
      dot.style.setProperty('--s',3+Math.random()*3+'px');
      dot.style.setProperty('--dur',4+Math.random()*7+'s');
      dot.style.animationDelay=-Math.random()*6+'s';layer.append(dot);
    }
    document.body.prepend(layer);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('#blog-widget-controls button');
    if(b){
      if(b.dataset.widget==='model'){
        root.dataset.blogModel=root.dataset.blogModel==='hidden'?(mobile.matches?'compact':'open'):(mobile.matches&&root.dataset.blogModel==='compact'?'open':'hidden');
      }else if(b.dataset.widget==='music'){
        root.dataset.blogMusic=root.dataset.blogMusic==='open'?'hidden':'open';
      }
      controls();return;
    }
    if(mobile.matches||reduced.matches||root.classList.contains('blog-focus')||e.target.closest('a,button,input,textarea,select,#oml2d-stage,.aplayer,#article-container'))return;
    if(document.querySelectorAll('.blog-sparkle').length>=8)return;
    const s=document.createElement('span');s.className='blog-sparkle';s.setAttribute('aria-hidden','true');s.textContent='✦';s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';document.body.append(s);setTimeout(()=>s.remove(),720);
  });
  let drag=null;
  const clamp=(v,min,max)=>Math.max(min,Math.min(Math.max(min,max),v));
  document.addEventListener('pointerdown',e=>{
    const stage=e.target.closest('#oml2d-stage');
    if(!stage||e.button!==0||e.target.closest('button,a,input')||root.classList.contains('blog-focus'))return;
    const r=stage.getBoundingClientRect();
    if(r.width<1||r.height<1)return;
    drag={stage,id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,width:r.width,height:r.height,started:false};
  },true);
  window.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.started&&Math.hypot(dx,dy)<6)return;
    if(!drag.started){drag.started=true;drag.stage.classList.add('blog-dragging');try{drag.stage.setPointerCapture(e.pointerId);}catch(_){}}
    const stage=drag.stage;
    const left=clamp(drag.left+dx,0,innerWidth-drag.width),top=clamp(drag.top+dy,0,innerHeight-drag.height);
    stage.style.setProperty('position','fixed','important');stage.style.setProperty('left',left+'px','important');
    stage.style.setProperty('top',(top-Math.max(0,stage.offsetHeight-drag.height))+'px','important');
    stage.style.setProperty('right','auto','important');stage.style.setProperty('bottom','auto','important');
    if(e.cancelable)e.preventDefault();
  },{passive:false});
  const end=e=>{if(!drag||e.pointerId!==drag.id)return;drag.stage.classList.remove('blog-dragging');drag=null;};
  window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  const players=new WeakSet();
  let attempts=0,audioTimer=0;
  function hookAudio(){
    const list=window.aplayers;
    if(Array.isArray(list))list.forEach(ap=>{
      if(!ap||players.has(ap)||typeof ap.on!=='function')return;
      players.add(ap);
      let skipped=0;
      ap.on('durationchange',()=>{
        const d=ap.audio&&ap.audio.duration;
        if(d&&isFinite(d)&&d>1&&d<=35&&ap.list&&ap.list.audios.length>1&&skipped<Math.min(3,ap.list.audios.length-1)){
          skipped++;ap.skipForward();
        }else if(d>35)skipped=0;
      });
    });
    if(++attempts>=25)clearInterval(audioTimer);
  }
  function mount(){controls();particles();attempts=0;clearInterval(audioTimer);audioTimer=setInterval(hookAudio,1000);hookAudio();}
  reduced.addEventListener('change',particles);
  mobile.addEventListener('change',()=>{root.dataset.blogModel=mobile.matches?'compact':'open';root.dataset.blogMusic=mobile.matches?'hidden':'open';controls();});
  document.addEventListener('pjax:complete',mount);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
