// 一言 API 轮播 - 每次打字循环都请求新句子
(function() {
  if (!document.body.classList.contains('home')) return;

  let typedInstance = null;
  const subtitleElement = document.querySelector('#subtitle');
  if (!subtitleElement) return;

  // 获取一言 API
  async function fetchHitokoto() {
    try {
      const response = await fetch('https://v1.hitokoto.cn/?c=a&c=b&c=d&c=i&c=k');
      const data = await response.json();
      return data.hitokoto || '人生苦短，我用 Python';
    } catch (error) {
      console.warn('一言 API 请求失败，使用默认句子');
      const defaultSentences = [
        'No Game No Life',
        'Aschento!',
        '世界线变动率 1.048596%',
        'El Psy Kongroo',
        '命运石之门正在开启...'
      ];
      return defaultSentences[Math.floor(Math.random() * defaultSentences.length)];
    }
  }

  // 初始化打字机
  async function initTyped() {
    const sentence = await fetchHitokoto();

    if (typedInstance) {
      typedInstance.destroy();
    }

    typedInstance = new Typed('#subtitle', {
      strings: [sentence],
      startDelay: 300,
      typeSpeed: 150,
      backSpeed: 100,
      backDelay: 2000,
      loop: false,
      showCursor: true,
      onComplete: function() {
        // 打完一句后，延迟 2 秒重新获取并打字
        setTimeout(() => {
          initTyped();
        }, 2000);
      }
    });
  }

  // 等待 Typed.js 加载完成
  function waitForTyped() {
    if (typeof Typed !== 'undefined') {
      // 禁用 Butterfly 默认的打字机初始化
      if (window.typed && window.typed.destroy) {
        window.typed.destroy();
      }
      initTyped();
    } else {
      setTimeout(waitForTyped, 100);
    }
  }

  document.addEventListener('DOMContentLoaded', waitForTyped);
})();
