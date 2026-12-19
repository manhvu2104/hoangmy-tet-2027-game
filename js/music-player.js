// Trình phát Nhạc Tết Việt Nam (có ca sĩ hát) qua YouTube IFrame API + Fallback Web Audio
window.HOANGMY_MUSIC = (function () {
  const PLAYLIST = [
    {
      id: "gOtfJ151ue4",
      title: "Tết Đong Đầy",
      artist: "KHOA x Kay Trần x Duck V"
    },
    {
      id: "kDmOOj5Y0DI",
      title: "Chuyện Cũ Bỏ Qua",
      artist: "Bích Phương"
    },
    {
      id: "YGhE2HZ8g8M",
      title: "Tết Này Con Sẽ Về",
      artist: "Bùi Công Nam"
    },
    {
      id: "jzEvgbipfKk",
      title: "Ngày Xuân Long Phụng Sum Vầy",
      artist: "Bích Phương"
    },
    {
      id: "vTJdVE_gjI0",
      title: "Đi Về Nhà",
      artist: "Đen x JustaTee"
    },
    {
      id: "iUcafIcddaI",
      title: "Chuyện Cũ Bỏ Qua (Gala Nhạc Việt)",
      artist: "Minh Hằng"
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
      useFallback
    };
  }

  function onChange(fn) {
    if (typeof fn === "function") listeners.push(fn);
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
      if (pendingPlay && window.HOANGMY_SOUND) {
        window.HOANGMY_SOUND.startMusic();
        isPlaying = true;
        pendingPlay = false;
        notify();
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
    try {
      ytPlayer = new window.YT.Player(targetId, {
        height: "1",
        width: "1",
        videoId: PLAYLIST[currentIndex].id,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin
        },
        events: {
          onReady: function () {
            ytReady = true;
            useFallback = false;
            try { ytPlayer.setVolume(80); } catch (_) {}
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
              if (window.HOANGMY_SOUND && window.HOANGMY_SOUND.isMusicPlaying()) {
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
              }
            } else {
              // All tracks failed/blocked -> gracefully fallback to built-in spring melody
              useFallback = true;
              if (window.HOANGMY_SOUND) {
                window.HOANGMY_SOUND.startMusic();
                isPlaying = true;
              }
              notify();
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
      if (window.HOANGMY_SOUND) {
        window.HOANGMY_SOUND.startMusic();
        isPlaying = true;
        notify();
      }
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
      ytPlayer.playVideo();
      isPlaying = true;
      notify();
    } catch (_) {
      useFallback = true;
      if (window.HOANGMY_SOUND) {
        window.HOANGMY_SOUND.startMusic();
        isPlaying = true;
      }
      notify();
    }
  }

  function pause() {
    pendingPlay = false;
    isPlaying = false;
    if (window.HOANGMY_SOUND && window.HOANGMY_SOUND.isMusicPlaying()) {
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
    if (window.HOANGMY_SOUND && window.HOANGMY_SOUND.isMusicPlaying()) {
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
      if (shouldPlay && window.HOANGMY_SOUND) {
        window.HOANGMY_SOUND.startMusic();
        isPlaying = true;
      }
      notify();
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
    prev
  };
})();
