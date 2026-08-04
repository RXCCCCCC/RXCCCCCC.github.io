// l2d-widget kanban init (oh-my-live2d rewrite)
// global export: window.L2D_WIDGET.createWidget
(function () {
  var CDN_LIST = [
    'https://cdn.jsdelivr.net/npm/l2d-widget@0.1.1/dist/index.min.js',
    'https://unpkg.com/l2d-widget@0.1.1/dist/index.min.js'
  ];

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(src); };
      s.onerror = function () { reject(new Error('load failed: ' + src)); };
      document.body.appendChild(s);
    });
  }

  function resolveCreateWidget() {
    var L2D = window.L2D_WIDGET || window.l2d_widget || window.L2dWidget;
    if (!L2D) return null;
    if (typeof L2D.createWidget === 'function') return L2D.createWidget.bind(L2D);
    if (L2D.default && typeof L2D.default.createWidget === 'function') {
      return L2D.default.createWidget.bind(L2D.default);
    }
    return null;
  }

  function initWidget() {
    var createWidget = resolveCreateWidget();
    if (!createWidget) {
      console.warn(
        '[l2d-widget] createWidget not found, keys:',
        Object.keys(window).filter(function (k) { return /l2d/i.test(k); })
      );
      return;
    }

    try {
      var widget = createWidget({
        model: {
          path: '/live2d/sekai/miku-collabo/21miku_collabo01_t2.model3.json',
          scale: 0.06,
          tips: false
        },
        position: 'bottom-right',
        size: { width: 150, height: 210 },
        primaryColor: 'rgba(255,154,196,0.9)'
      });
      window.__L2D_WIDGET_INSTANCE__ = widget;
      console.log('[l2d-widget] init ok');
      document.dispatchEvent(new CustomEvent('l2d-widget:ready', { detail: { widget: widget } }));
    } catch (e) {
      console.error('[l2d-widget] init error:', e);
    }
  }

  function loadFromList(index) {
    if (index >= CDN_LIST.length) {
      console.warn('[l2d-widget] all CDN failed');
      return;
    }
    loadScript(CDN_LIST[index])
      .then(function (src) {
        console.log('[l2d-widget] script loaded:', src);
        initWidget();
      })
      .catch(function (err) {
        console.warn('[l2d-widget]', err.message, 'try next CDN...');
        loadFromList(index + 1);
      });
  }

  if (resolveCreateWidget()) {
    initWidget();
  } else {
    loadFromList(0);
  }
})();