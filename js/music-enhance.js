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
