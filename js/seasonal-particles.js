// 固定樱花粒子效果（全年）
(function() {
  // 动态加载粒子脚本
  const script = document.createElement('script');
  script.src = 'https://fastly.jsdelivr.net/gh/theme-next/theme-next-canvas-nest@1.0.0/canvas-nest.min.js';
  script.onload = function() {
    // 樱花效果配置
    if (typeof CanvasNest !== 'undefined') {
      new CanvasNest(document.body, {
        color: '255,182,193', // 粉色
        opacity: 0.5,
        count: 50,
        zIndex: -1
      });
    }
  };
  document.body.appendChild(script);
})();
