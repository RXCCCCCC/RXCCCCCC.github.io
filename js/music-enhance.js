// 音乐播放器增强：自动跳过 30s 试听残曲（VIP 试听通常恰好 30 秒）
(function () {
  var SKIP_MAX_SECONDS = 35;

  function hookPlayer() {
    if (!window.aplayers || !window.aplayers.length) {
      return setTimeout(hookPlayer, 1200);
    }
    window.aplayers.forEach(function (ap) {
      if (ap.__skipShortHooked) return;
      ap.__skipShortHooked = true;
      ap.on('durationchange', function () {
        var d = ap.audio && ap.audio.duration;
        if (d && isFinite(d) && d > 1 && d <= SKIP_MAX_SECONDS && ap.list.audios.length > 1) {
          console.log('[music-enhance] 跳过试听残曲 (' + Math.round(d) + 's):', ap.list.audios[ap.list.index].name);
          ap.skipForward();
          ap.play();
        }
      });
    });
  }

  hookPlayer();
})();

// Keep the global APlayer registered when Butterfly runs Meting again on PJAX.
// The old Meting build clears window.aplayers even for a mounted no-destroy player.
(function () {
  'use strict';
  if (window.__rxMusicLifecycleGuard) return;
  window.__rxMusicLifecycleGuard = true;

  function isPersistent(player) {
    return !!(player && player.options && player.options.fixed &&
      player.container && player.container.isConnected &&
      player.container.classList.contains('no-destroy'));
  }

  function installGuard() {
    var hooks = window.globalFn && window.globalFn.pjaxComplete;
    var original = hooks && hooks.runMetingJS;
    if (typeof original !== 'function') return false;
    if (original.__rxKeepFixed) return true;

    function guardedMeting() {
      var players = Array.isArray(window.aplayers) ? window.aplayers : [];
      var persistent = players.filter(isPersistent);
      var mounted = new Set(persistent.map(function (p) { return p.container; }));
      var nodes = Array.from(document.querySelectorAll('.aplayer'));

      // Nothing new to initialize on ordinary blog pages. Do not invoke the old
      // Meting loader: it would discard the active fixed player's registry entry.
      if (persistent.length && nodes.every(function (node) { return mounted.has(node); })) {
        return;
      }

      // Preserve the original loader for future articles with their own players.
      // Reattach the existing global instances if the loader reset its registry.
      try {
        return original.apply(this, arguments);
      } finally {
        if (persistent.length) {
          var current = Array.isArray(window.aplayers) ? window.aplayers : [];
          persistent.forEach(function (player) {
            if (isPersistent(player) && current.indexOf(player) === -1) current.unshift(player);
          });
          window.aplayers = current;
        }
      }
    }

    guardedMeting.__rxKeepFixed = true;
    hooks.runMetingJS = guardedMeting;
    return true;
  }

  // This script precedes Meting and the theme's callback registration.
  // Install after the initial document has been parsed, before PJAX navigation.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installGuard, { once: true });
  } else {
    installGuard();
  }
  window.addEventListener('load', installGuard, { once: true });
})();
