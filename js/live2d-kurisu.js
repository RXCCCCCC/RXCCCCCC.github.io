// Oh My Live2D - 红莉栖看板娘配置（可拖动 + 辉光管气泡 + 唤回按钮）
// https://oml2d.com/guide/
(function () {
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/oh-my-live2d@latest';
  script.onload = function () {
    const { loadOml2d } = window.OML2D;

    const kurisuMessages = {
      'default': [
        'El Psy Kongroo.', 'Christina在此为您服务。',
        '时间机器的理论基础，你理解了吗？', '助手可不是什么随便的称呼。',
        '我是Amadeus，红莉栖的数字人格。',
        '世界线变动率 1.048596%', '这就是命运石之门的选择。'
      ],
      'morning': ['早上好，今天也要好好研究哦。', '早晨的大脑效率最高。'],
      'afternoon': ['下午了，休息一下吧。', '持续工作会降低效率的。'],
      'evening': ['晚上好，夜晚适合深度思考。', '夜深了，别忘保存进度。']
    };
    const randomMessage = (arr) => arr[Math.floor(Math.random() * arr.length)];

    let oml2d = loadOml2d({
      dockedPosition: 'right',
      mobileDisplay: false,
      models: [{
        path: '/live2d/kurisu/amadeusV1.model3.json',
        scale: 0.08,
        position: [0, 60],
        stageStyle: { width: 280, height: 350 }
      }],
      tips: {
        style: {
          width: 230, height: 'auto', right: '10px', top: '-70px',
          padding: '10px 14px', fontSize: '14px',
          fontFamily: "'Courier New', 'Consolas', monospace",
          fontWeight: '600', letterSpacing: '1px', color: '#ff9b2f',
          textShadow: '0 0 5px rgba(255,155,47,0.9), 0 0 12px rgba(255,100,20,0.6), 0 0 24px rgba(255,80,10,0.35)',
          background: 'linear-gradient(180deg, rgba(24,12,4,0.95), rgba(10,5,2,0.95))',
          border: '1px solid rgba(255,155,47,0.4)',
          boxShadow: '0 0 12px rgba(255,120,30,0.35), inset 0 0 18px rgba(255,120,30,0.12)',
          borderRadius: '6px', textAlign: 'center', wordWrap: 'break-word'
        },
        mobileStyle: { display: 'none' },
        welcomeTips: {
          message: {
            daybreak: randomMessage(kurisuMessages.morning),
            morning: randomMessage(kurisuMessages.morning),
            noon: randomMessage(kurisuMessages.afternoon),
            afternoon: randomMessage(kurisuMessages.afternoon),
            dusk: randomMessage(kurisuMessages.evening),
            night: randomMessage(kurisuMessages.evening),
            lateNight: randomMessage(kurisuMessages.evening),
            weeHours: randomMessage(kurisuMessages.evening)
          },
          duration: 4000
        },
        idleTips: { wordTheDay() { return randomMessage(kurisuMessages.default); }, duration: 6000, interval: 15000 },
        copyTips: { message: ['复制了什么内容吗？记得注明出处哦。'], duration: 3000 }
      },
      menus: {
        items: [
          {
            id: 'rest', icon: 'icon-rest', title: '休息',
            onClick(o) {
              o.stageSlideOut();
              o.tips.notification('我先退下了，需要时再叫我。', 3000);
              setTimeout(() => o.clearTips(), 3000);
              setTimeout(showRecall, 1500);
            }
          },
          {
            id: 'about', icon: 'icon-about', title: '关于',
            onClick() { window.open('https://github.com/Rukina-Shino/kurisu-live2d'); }
          }
        ]
      }
    });

    // ===== 唤回按钮 =====
    let recallBtn = null;
    function showRecall() {
      if (recallBtn) return;
      recallBtn = document.createElement('div');
      recallBtn.id = 'kurisu-recall';
      recallBtn.innerHTML = '🌸';
      recallBtn.title = '召唤红莉栖';
      recallBtn.addEventListener('click', function () {
        if (oml2d && oml2d.stageSlideIn) oml2d.stageSlideIn();
        if (recallBtn) { recallBtn.remove(); recallBtn = null; }
      });
      document.body.appendChild(recallBtn);
    }

    // ===== 拖动：固定定位 + 监听库的滑出动画，动画结束后复位 =====
    function enableDrag() {
      const stage = document.getElementById('oml2d-stage');
      if (!stage) return setTimeout(enableDrag, 1000);

      let posX = Math.max(0, window.innerWidth - 290);
      let posY = Math.max(0, window.innerHeight - 370);
      let dragging = false, moved = false;
      let startX = 0, startY = 0, lastX = 0, lastY = 0;

      // 切到固定定位
      stage.style.position = 'fixed';
      stage.style.right = 'auto';
      stage.style.bottom = 'auto';

      function applyPos() {
        stage.style.left = posX + 'px';
        stage.style.top = posY + 'px';
      }
      applyPos();
      stage.style.cursor = 'grab';
      stage.style.touchAction = 'none';

      // 监听库动画：库做滑出/滑入时用 transform，结束后 transform 会归零或被库清除
      // 我们用 transitionend 复位定位，让 transform 始终不影响固定位置
      let suppressing = false;
      const observer = new MutationObserver(function () {
        const cs = getComputedStyle(stage);
        const t = cs.transform;
        if (!t || t === 'none') return;
        const m = t.match(/matrix\(([^)]+)\)/);
        if (m) {
          const tx = parseFloat(m[1].split(',')[4]);
          const ty = parseFloat(m[1].split(',')[5]);
          // 库在做大位移动画（滑出屏幕）
          if (Math.abs(tx) > 100 || Math.abs(ty) > 100) {
            suppressing = true;
          } else {
            suppressing = false;
          }
        }
      });
      observer.observe(stage, { attributes: true, attributeFilter: ['style', 'class'] });

      stage.addEventListener('pointerdown', function (e) {
        if (suppressing) return; // 动画中禁止拖动
        dragging = true; moved = false;
        startX = lastX = e.clientX;
        startY = lastY = e.clientY;
        stage.style.cursor = 'grabbing';
        e.stopPropagation();
      });

      window.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 6) moved = true;
        if (moved) {
          const w = stage.offsetWidth || 280;
          const h = stage.offsetHeight || 350;
          posX = Math.max(0, Math.min(window.innerWidth - w, posX + dx));
          posY = Math.max(0, Math.min(window.innerHeight - h, posY + dy));
          applyPos();
        }
      });

      window.addEventListener('pointerup', function () {
        if (!dragging) return;
        dragging = false;
        stage.style.cursor = 'grab';
        if (moved) {
          const stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
          stage.addEventListener('click', stop, { capture: true, once: true });
        }
      });
    }

    // 唤回按钮样式
    const style = document.createElement('style');
    style.textContent = `
      #kurisu-recall{
        position:fixed;right:24px;bottom:24px;z-index:99999;
        width:52px;height:52px;border-radius:50%;
        display:flex;align-items:center;justify-content:center;
        font-size:26px;cursor:pointer;
        background:linear-gradient(135deg,rgba(255,182,217,.9),rgba(196,144,255,.85));
        box-shadow:0 4px 18px rgba(196,144,255,.5),inset 0 1px 0 rgba(255,255,255,.6);
        backdrop-filter:blur(8px);transition:transform .3s;
        animation:recall-pulse 2.4s ease-in-out infinite;
      }
      #kurisu-recall:hover{transform:scale(1.15) rotate(15deg);}
      @keyframes recall-pulse{
        0%,100%{box-shadow:0 4px 18px rgba(196,144,255,.4),inset 0 1px 0 rgba(255,255,255,.6);}
        50%{box-shadow:0 4px 28px rgba(255,150,210,.8),inset 0 1px 0 rgba(255,255,255,.6);}
      }
    `;
    document.head.appendChild(style);

    enableDrag();
  };

  document.body.appendChild(script);
})();
