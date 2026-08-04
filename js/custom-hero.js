// 首屏全屏化 + 下滑箭头
(function() {
  // 仅首页执行
  if (!document.body.classList.contains('home')) return;

  // 等待 DOM 加载完成
  document.addEventListener('DOMContentLoaded', function() {
    const pageHeader = document.getElementById('page-header');
    if (!pageHeader) return;

    // 添加下滑箭头
    const scrollDownArrow = document.createElement('div');
    scrollDownArrow.id = 'scroll-down';
    scrollDownArrow.innerHTML = '<i class="fas fa-angle-down"></i>';
    pageHeader.appendChild(scrollDownArrow);

    // 点击箭头平滑滚动到内容区
    scrollDownArrow.addEventListener('click', function() {
      const contentStart = document.getElementById('content-inner') || document.getElementById('recent-posts');
      if (contentStart) {
        const targetPosition = contentStart.getBoundingClientRect().top + window.pageYOffset - 80;
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });
      }
    });

    // 滚动后隐藏箭头
    let ticking = false;
    window.addEventListener('scroll', function() {
      if (!ticking) {
        window.requestAnimationFrame(function() {
          const scrolled = window.pageYOffset || document.documentElement.scrollTop;
          if (scrolled > 100) {
            scrollDownArrow.style.opacity = '0';
            scrollDownArrow.style.pointerEvents = 'none';
          } else {
            scrollDownArrow.style.opacity = '1';
            scrollDownArrow.style.pointerEvents = 'auto';
          }
          ticking = false;
        });
        ticking = true;
      }
    });
  });
})();
