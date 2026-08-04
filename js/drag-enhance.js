// live2d drag enhance: only drag l2d stage after it is fully visible; never drag aplayer
(function () {
  var STAGE_W = 150;
  var STAGE_H = 210;

  function isAplayerRelated(el) {
    return !!(el && el.closest && el.closest('.aplayer, #loading-box, #loading-bg, #web_bg, canvas.fireworks, #canvas_nest'));
  }

  function isEffectCanvas(canvas) {
    if (!canvas) return true;
    if (canvas.classList && canvas.classList.contains('fireworks')) return true;
    if (canvas.id && /loading|nest|ribbon|sakura|particle|c_n/i.test(canvas.id)) return true;
    var r = canvas.getBoundingClientRect();
    // effect canvases are usually full-viewport
    if (r.width > window.innerWidth * 0.8 && r.height > window.innerHeight * 0.8) return true;
    return false;
  }

  function isOnscreenReady(stage) {
    if (!stage) return false;
    var rect = stage.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return false;
    // must mostly sit inside the viewport (entry animation often starts off-screen)
    var visibleW = Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0);
    var visibleH = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
    if (visibleW < rect.width * 0.5 || visibleH < rect.height * 0.5) return false;
    var cs = getComputedStyle(stage);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (parseFloat(cs.opacity || '1') < 0.2) return false;
    // wait until entry transform settles near identity
    var tf = cs.transform;
    if (tf && tf !== 'none') {
      // matrix(a,b,c,d,tx,ty) — reject large translate from fade/slide-in
      var m = tf.match(/matrix\(([^)]+)\)/);
      if (m) {
        var parts = m[1].split(',').map(function (x) { return parseFloat(x.trim()); });
        var tx = parts[4] || 0;
        var ty = parts[5] || 0;
        if (Math.abs(tx) > 8 || Math.abs(ty) > 8) return false;
      }
    }
    return true;
  }

  function freezePosition(stage) {
    var rect = stage.getBoundingClientRect();
    var w = rect.width || stage.offsetWidth || STAGE_W;
    var h = rect.height || stage.offsetHeight || STAGE_H;
    // clamp into viewport so entry animation / subpixel offsets never leave it half off-screen
    var x = Math.max(0, Math.min(window.innerWidth - w, rect.left));
    var y = Math.max(0, Math.min(window.innerHeight - h, rect.top));
    stage.style.position = 'fixed';
    stage.style.left = x + 'px';
    stage.style.top = y + 'px';
    stage.style.right = 'auto';
    stage.style.bottom = 'auto';
    stage.style.margin = '0';
    stage.style.transform = 'none';
    stage.style.zIndex = stage.style.zIndex || '9999';
    stage.dataset.dragPosReady = '1';
    return { x: x, y: y };
  }

  function enableDrag(stage) {
    if (!stage || stage.__dragWrapped) return false;
    if (!isOnscreenReady(stage)) return false;

    stage.__dragWrapped = true;
    stage.classList.add('l2d-draggable-stage');
    stage.style.cursor = 'grab';
    stage.style.touchAction = 'none';
    stage.style.pointerEvents = 'auto';

    // ensure canvas can receive events
    var canvas = stage.querySelector('canvas');
    if (canvas) {
      canvas.style.pointerEvents = 'auto';
      canvas.style.cursor = 'grab';
    }

    var dragging = false;
    var moved = false;
    var startX = 0;
    var startY = 0;
    var lastX = 0;
    var lastY = 0;
    var posX = 0;
    var posY = 0;

    function onDown(e) {
      if (e.button != null && e.button !== 0) return;
      // freeze current on-screen position only when user starts dragging
      var pos = freezePosition(stage);
      posX = pos.x;
      posY = pos.y;
      dragging = true;
      moved = false;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      stage.style.cursor = 'grabbing';
      if (canvas) canvas.style.cursor = 'grabbing';
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      e.stopPropagation();
    }

    function onMove(e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 6) moved = true;
      if (!moved) return;

      var w = stage.offsetWidth || STAGE_W;
      var h = stage.offsetHeight || STAGE_H;
      posX = Math.max(0, Math.min(window.innerWidth - w, posX + dx));
      posY = Math.max(0, Math.min(window.innerHeight - h, posY + dy));
      stage.style.left = posX + 'px';
      stage.style.top = posY + 'px';
      if (e.cancelable) e.preventDefault();
    }

    function onUp() {
      if (!dragging) return;
      dragging = false;
      stage.style.cursor = 'grab';
      if (canvas) canvas.style.cursor = 'grab';
      if (moved) {
        var stop = function (ev) {
          ev.stopPropagation();
          ev.preventDefault();
        };
        stage.addEventListener('click', stop, { capture: true, once: true });
        if (canvas) canvas.addEventListener('click', stop, { capture: true, once: true });
      }
    }

    stage.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    // pre-freeze once ready so it doesn't jump later from library restyles
    freezePosition(stage);
    console.log('[drag-enhance] live2d stage ready & draggable');
    return true;
  }

  function findLive2dStages() {
    var found = [];
    var seen = new Set();

    // 1) structural: fixed/absolute container with small canvas child
    document.querySelectorAll('canvas').forEach(function (canvas) {
      if (isEffectCanvas(canvas) || isAplayerRelated(canvas)) return;
      var r = canvas.getBoundingClientRect();
      if (r.width < 60 || r.width > 500 || r.height < 60 || r.height > 700) return;

      var stage = canvas.parentElement;
      while (stage && stage !== document.body) {
        if (isAplayerRelated(stage)) return;
        var cs = getComputedStyle(stage);
        if (cs.position === 'fixed' || cs.position === 'absolute') {
          var w = stage.offsetWidth || parseInt(cs.width, 10) || 0;
          var h = stage.offsetHeight || parseInt(cs.height, 10) || 0;
          if (w >= 60 && w <= 600 && h >= 60 && h <= 700) {
            if (!seen.has(stage)) {
              seen.add(stage);
              found.push(stage);
            }
            return;
          }
        }
        stage = stage.parentElement;
      }
    });

    return found;
  }

  function hookLive2d() {
    var hit = false;
    findLive2dStages().forEach(function (stage) {
      if (enableDrag(stage)) hit = true;
    });
    return hit;
  }

  var pollTimer = null;
  function startPolling(maxTries) {
    if (pollTimer) return;
    var tries = 0;
    var limit = maxTries || 40; // ~24s
    pollTimer = setInterval(function () {
      var ok = hookLive2d();
      if (ok || ++tries > limit) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    }, 600);
  }

  function boot() {
    hookLive2d();
    startPolling(40);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  document.addEventListener('l2d-widget:ready', function () {
    // model may still be fading in; keep polling until on-screen
    setTimeout(function () {
      hookLive2d();
      startPolling(40);
    }, 300);
  });

  document.addEventListener('pjax:success', function () {
    // allow rebinding after pjax
    document.querySelectorAll('.l2d-draggable-stage').forEach(function (el) {
      el.__dragWrapped = false;
      delete el.dataset.dragPosReady;
    });
    boot();
  });
})();

