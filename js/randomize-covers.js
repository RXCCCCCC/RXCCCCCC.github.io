// 随机封面去重：给使用随机图 API 的封面/背景图追加唯一随机参数，
// 强制浏览器对所有图各自独立请求，避免同 URL 命中缓存导致多篇文章封面重复
(function () {
  var RANDOM_APIS = /t\.alcy\.cc|loliapi|dmoe\.cc|moegirl|api\.btstu/i;

  function uniqParam() {
    return '_r=' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function dedupeImg(img) {
    var src = img.src || '';
    if (!src || !RANDOM_APIS.test(src)) return;
    if (/[?&]_r=/.test(src)) return;
    img.src = src + (src.indexOf('?') === -1 ? '?' : '&') + uniqParam();
  }

  // 文章封面 + 背景图
  function run() {
    document.querySelectorAll('img.post-bg').forEach(dedupeImg);
    // 全站背景 #web_bg 用 background-image，追加随机参数强制每张不同
    var webBg = document.getElementById('web_bg');
    if (webBg) {
      var bg = getComputedStyle(webBg).backgroundImage || '';
      var m = bg.match(/url\(["']?([^"')]+)["']?\)/);
      if (m && RANDOM_APIS.test(m[1]) && !/[?&]_r=/.test(m[1])) {
        webBg.style.backgroundImage = 'url("' + m[1] + (m[1].indexOf('?') === -1 ? '?' : '&') + uniqParam() + '")';
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }

  // pjax 切页后重新处理
  document.addEventListener('pjax:success', run);
})();
