// Trình phát Nhạc Tết Việt Nam (nổi bật Trúc Nhân & các hit Xuân sôi động) qua YouTube IFrame API + Fallback Web Audio
window.HOANGMY_MUSIC = (function () {
  const PLAYLIST = [
    {
      id: "hjYOanJelUs",
      title: "Vạn Sự Như Ý",
      artist: "Trúc Nhân x DTAP",
      badge: "Trúc Nhân"
    },
    {
      id: "wUPA2utaTnY",
      title: "Tết Tấn Tới",
      artist: "Trúc Nhân x DTAP",
      badge: "Trúc Nhân"
    },
    {
      id: "ZO11T-qPNOc",
      title: "Chuyện Cũ Bỏ Qua",
      artist: "Trúc Nhân",
      badge: "Trúc Nhân"
    },
    {
      id: "YtH1P4X-8_o",
      title: "Tết Nhớ Tới Già",
      artist: "Trúc Nhân x HIEUTHUHAI x Bùi Công Nam",
      badge: "Trúc Nhân"
    },
    {
      id: "1seYuaWehxY",
      title: "Làm Gì Phải Hốt",
      artist: "JustaTee x Hoàng Thùy Linh x Đen",
      badge: "Sôi động"
    },
    {
      id: "gOtfJ151ue4",
      title: "Tết Đong Đầy",
      artist: "KHOA x Kay Trần x Duck V",
      badge: "Vui tươi"
    },
    {
      id: "YGhE2HZ8g8M",
      title: "Tết Này Con Sẽ Về",
      artist: "Bùi Công Nam",
      badge: "Ấm áp"
    },
    {
      id: "jzEvgbipfKk",
      title: "Ngày Xuân Long Phụng Sum Vầy",
      artist: "Bích Phương",
      badge: "Rộn ràng"
    },
    {
      id: "vTJdVE_gjI0",
      title: "Đi Về Nhà",
      artist: "Đen x JustaTee",
      badge: "Đoàn viên"
    },
    {
      id: "kDmOOj5Y0DI",
      title: "Chuyện Cũ Bỏ Qua",
      artist: "Bích Phương",
      badge: "Vui tươi"
    }
  ];

  let ytPlayer = null;
  let ytReady = false;
  let apiLoading = false;
  let currentIndex = 0;
  let isPlaying = false;
  let pendingPlay = false;
  let useFallback = false;
  let errorStreak = 0;
  let userVolume = 80;
  let duckTimer = null;
  let listeners = [];

  function notify() {
    const snap = getState();
    listeners.forEach((fn) => {
      try { fn(snap); } catch (_) {}
    });
  }

  function getState() {
    return {
      playlist: PLAYLIST,
      currentIndex,
      currentTrack: PLAYLIST[currentIndex],
      isPlaying,
      ytReady,
      useFallback,
      volume: userVolume
    };
  }

  function onChange(fn) {
    if (typeof fn === "function") listeners.push(fn);
  }

  function setVolume(vol) {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(vol) || 0)));
    userVolume = clamped;
    if (ytReady && ytPlayer && typeof ytPlayer.setVolume === "function") {
      try { ytPlayer.setVolume(userVolume); } catch (_) {}
    }
    notify();
  }

  function getVolume() {
    return userVolume;
  }

  // Hạ nhẹ âm lượng tạm thời khi có SFX lắc xăm/mở quẻ rồi khôi phục mượt
  function duck(duckVol = 28, durationMs = 1700) {
    if (!isPlaying || useFallback || !ytReady || !ytPlayer) return;
    const target = Math.min(userVolume, Math.max(5, Math.round(duckVol)));
    try { ytPlayer.setVolume(target); } catch (_) {}
    if (duckTimer) clearTimeout(duckTimer);
    duckTimer = setTimeout(() => {
      duckTimer = null;
      if (ytReady && ytPlayer) {
        try { ytPlayer.setVolume(userVolume); } catch (_) {}
      }
    }, Math.max(300, durationMs));
  }

  function fallbackStart() {
    useFallback = true;
    isPlaying = true;
    pendingPlay = false;
    if (window.HOANGMY_AUDIO && typeof window.HOANGMY_AUDIO.playGameBgm === "function") {
      window.HOANGMY_AUDIO.playGameBgm();
    } else if (window.HOANGMY_SOUND) {
      window.HOANGMY_SOUND.startMusic();
    }
    notify();
  }

  function loadYouTubeAPI() {
    if (apiLoading || (window.YT && window.YT.Player)) {
      if (window.YT && window.YT.Player && !ytPlayer) initPlayer();
      return;
    }
    apiLoading = true;
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof prevCallback === "function") prevCallback();
      initPlayer();
    };
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.async = true;
    tag.onerror = function () {
      useFallback = true;
      notify();
      if (pendingPlay) {
        fallbackStart();
      }
    };
    document.head.appendChild(tag);
  }

  function ensureHiddenContainer() {
    let el = document.getElementById("yt-music-host");
    if (!el) {
      el = document.createElement("div");
      el.id = "yt-music-host";
      el.style.cssText = "position:fixed;bottom:0;left:0;width:1px;height:1px;opacity:0.001;pointer-events:none;overflow:hidden;z-index:-1;";
      const inner = document.createElement("div");
      inner.id = "yt-music-player";
      el.appendChild(inner);
      document.body.appendChild(el);
    }
    return "yt-music-player";
  }

  function initPlayer() {
    if (ytPlayer) return;
    const targetId = ensureHiddenContainer();
    const playerVars = {
      autoplay: 0,
      controls: 0,
      disablekb: 1,
      fs: 0,
      modestbranding: 1,
      playsinline: 1,
      rel: 0
    };
    if (window.location.protocol && window.location.protocol.startsWith("http")) {
      playerVars.origin = window.location.origin;
    }
    try {
      ytPlayer = new window.YT.Player(targetId, {
        height: "1",
        width: "1",
        videoId: PLAYLIST[currentIndex].id,
        playerVars,
        events: {
          onReady: function () {
            ytReady = true;
            useFallback = false;
            try { ytPlayer.setVolume(userVolume); } catch (_) {}
            notify();
            if (pendingPlay) {
              pendingPlay = false;
              play();
            }
          },
          onStateChange: function (e) {
            if (!window.YT) return;
            if (e.data === window.YT.PlayerState.PLAYING) {
              isPlaying = true;
              errorStreak = 0;
              useFallback = false;
              // Chỉ tự tắt HOANGMY_SOUND ở trang minigame.html khi không có AudioCoordinator
              if (!window.HOANGMY_AUDIO && window.HOANGMY_SOUND && window.HOANGMY_SOUND.isMusicPlaying()) {
                window.HOANGMY_SOUND.stopMusic(false);
              }
              notify();
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              isPlaying = false;
              notify();
            } else if (e.data === window.YT.PlayerState.ENDED) {
              next(true);
            }
          },
          onError: function () {
            errorStreak += 1;
            if (errorStreak < PLAYLIST.length) {
              currentIndex = (currentIndex + 1) % PLAYLIST.length;
              notify();
              if (ytReady && ytPlayer && isPlaying) {
                try { ytPlayer.loadVideoById(PLAYLIST[currentIndex].id); } catch (_) {}
              } else if (ytReady && ytPlayer) {
                try { ytPlayer.cueVideoById(PLAYLIST[currentIndex].id); } catch (_) {}
              }
            } else {
              // Toàn bộ bài YouTube đều lỗi / bị chặn nhúng -> chuyển về nhạc nền ngũ cung xuân
              fallbackStart();
            }
          }
        }
      });
    } catch (_) {
      useFallback = true;
      notify();
    }
  }

  function play() {
    if (useFallback) {
      fallbackStart();
      return;
    }
    if (!ytReady || !ytPlayer) {
      pendingPlay = true;
      isPlaying = true;
      loadYouTubeAPI();
      notify();
      return;
    }
    try {
      ytPlayer.setVolume(userVolume);
      ytPlayer.playVideo();
      isPlaying = true;
      notify();
    } catch (_) {
      fallbackStart();
    }
  }

  function pause() {
    pendingPlay = false;
    isPlaying = false;
    if (duckTimer) {
      clearTimeout(duckTimer);
      duckTimer = null;
    }
    if ((useFallback || !window.HOANGMY_AUDIO) && window.HOANGMY_SOUND && window.HOANGMY_SOUND.isMusicPlaying()) {
      window.HOANGMY_SOUND.stopMusic(false);
    }
    if (ytReady && ytPlayer) {
      try { ytPlayer.pauseVideo(); } catch (_) {}
    }
    notify();
  }

  function stop() {
    pendingPlay = false;
    isPlaying = false;
    if (duckTimer) {
      clearTimeout(duckTimer);
      duckTimer = null;
    }
    if ((useFallback || !window.HOANGMY_AUDIO) && window.HOANGMY_SOUND && window.HOANGMY_SOUND.isMusicPlaying()) {
      window.HOANGMY_SOUND.stopMusic(false);
    }
    if (ytReady && ytPlayer) {
      try {
        ytPlayer.stopVideo();
        ytPlayer.seekTo(0, true);
      } catch (_) {}
    }
    notify();
  }

  function togglePlay() {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
    return isPlaying;
  }

  function selectTrack(index, autoPlay) {
    const safeIdx = ((index % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length;
    currentIndex = safeIdx;
    const shouldPlay = autoPlay !== undefined ? autoPlay : isPlaying;
    errorStreak = 0;

    if (useFallback) {
      if (shouldPlay) fallbackStart();
      else notify();
      return;
    }

    if (!ytReady || !ytPlayer) {
      pendingPlay = shouldPlay;
      isPlaying = shouldPlay;
      loadYouTubeAPI();
      notify();
      return;
    }

    try {
      if (shouldPlay) {
        ytPlayer.setVolume(userVolume);
        ytPlayer.loadVideoById(PLAYLIST[currentIndex].id);
        isPlaying = true;
      } else {
        ytPlayer.cueVideoById(PLAYLIST[currentIndex].id);
        isPlaying = false;
      }
    } catch (_) {
      useFallback = true;
    }
    notify();
  }

  function next(autoPlay) {
    selectTrack(currentIndex + 1, autoPlay !== undefined ? autoPlay : true);
  }

  function prev(autoPlay) {
    selectTrack(currentIndex - 1, autoPlay !== undefined ? autoPlay : true);
  }

  // Preload YouTube API silently after DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      ensureHiddenContainer();
      loadYouTubeAPI();
    });
  } else {
    ensureHiddenContainer();
    loadYouTubeAPI();
  }

  return {
    getState,
    onChange,
    play,
    pause,
    stop,
    togglePlay,
    selectTrack,
    next,
    prev,
    setVolume,
    getVolume,
    duck
  };
})();
