// Bộ điều phối âm thanh 2 chiều — Tự động pause nhạc Landing Page khi phát nhạc Game (và ngược lại)
window.HOANGMY_AUDIO = (function () {
  const MUSIC = window.HOANGMY_MUSIC;
  const SOUND = window.HOANGMY_SOUND;

  let activeChannel = "none"; // "none" | "landing" | "game"
  let autoPausedBy = null; // null | "landing" | "game"
  let internalGuard = false;
  let listeners = [];

  function getState() {
    const landing = MUSIC ? MUSIC.getState() : {
      playlist: [],
      currentIndex: 0,
      currentTrack: null,
      isPlaying: false,
      ytReady: false,
      useFallback: false,
      volume: 80
    };
    const gameBgmPlaying = SOUND ? SOUND.isMusicPlaying() : false;
    const sfxEnabled = SOUND ? SOUND.isSfxEnabled() : true;
    return {
      activeChannel,
      autoPausedBy,
      landing,
      gameBgmPlaying,
      sfxEnabled
    };
  }

  function notify() {
    const snap = getState();
    listeners.forEach((fn) => {
      try { fn(snap); } catch (_) {}
    });
  }

  function onChange(fn) {
    if (typeof fn === "function") listeners.push(fn);
  }

  function pauseGameInternal(setReason) {
    if (!SOUND || !SOUND.isMusicPlaying()) return false;
    internalGuard = true;
    try {
      SOUND.pauseMusic();
    } finally {
      internalGuard = false;
    }
    if (setReason) autoPausedBy = "landing";
    return true;
  }

  function pauseLandingInternal(setReason) {
    if (!MUSIC || !MUSIC.getState().isPlaying) return false;
    internalGuard = true;
    try {
      MUSIC.pause();
    } finally {
      internalGuard = false;
    }
    if (setReason) autoPausedBy = "game";
    return true;
  }

  // ===== KÊNH 1: NHẠC TẾT LANDING PAGE (YouTube IFrame API) =====
  function playLanding() {
    const pausedGame = pauseGameInternal(true);
    if (!pausedGame && autoPausedBy === "game") {
      autoPausedBy = null;
    }
    activeChannel = "landing";
    if (MUSIC) MUSIC.play();
    notify();
    return getState();
  }

  function pauseLanding() {
    if (MUSIC) MUSIC.pause();
    if (activeChannel === "landing") activeChannel = "none";
    if (autoPausedBy === "game") autoPausedBy = null;
    notify();
    return getState();
  }

  function stopLanding() {
    if (MUSIC) MUSIC.stop();
    if (activeChannel === "landing") activeChannel = "none";
    if (autoPausedBy === "game") autoPausedBy = null;
    notify();
    return getState();
  }

  function toggleLanding() {
    if (MUSIC && MUSIC.getState().isPlaying && !MUSIC.getState().useFallback) {
      return pauseLanding();
    }
    if (MUSIC && MUSIC.getState().isPlaying && MUSIC.getState().useFallback) {
      return pauseGameBgm();
    }
    return playLanding();
  }

  function selectLandingTrack(index) {
    const pausedGame = pauseGameInternal(true);
    if (!pausedGame && autoPausedBy === "game") {
      autoPausedBy = null;
    }
    activeChannel = "landing";
    if (MUSIC) MUSIC.selectTrack(index, true);
    notify();
    return getState();
  }

  function nextLanding() {
    const pausedGame = pauseGameInternal(true);
    if (!pausedGame && autoPausedBy === "game") {
      autoPausedBy = null;
    }
    activeChannel = "landing";
    if (MUSIC) MUSIC.next(true);
    notify();
    return getState();
  }

  function prevLanding() {
    const pausedGame = pauseGameInternal(true);
    if (!pausedGame && autoPausedBy === "game") {
      autoPausedBy = null;
    }
    activeChannel = "landing";
    if (MUSIC) MUSIC.prev(true);
    notify();
    return getState();
  }

  function setLandingVolume(vol) {
    if (MUSIC) MUSIC.setVolume(vol);
    notify();
  }

  // ===== KÊNH 2: NHẠC NỀN GAME (Web Audio API Ngũ Cung Xuân) =====
  function playGameBgm() {
    const pausedLanding = pauseLandingInternal(true);
    if (!pausedLanding && autoPausedBy === "landing") {
      autoPausedBy = null;
    }
    activeChannel = "game";
    if (SOUND) SOUND.startMusic();
    notify();
    return getState();
  }

  function pauseGameBgm() {
    if (SOUND) SOUND.pauseMusic();
    if (activeChannel === "game") activeChannel = "none";
    if (autoPausedBy === "landing") autoPausedBy = null;
    notify();
    return getState();
  }

  function toggleGameBgm() {
    if (SOUND && SOUND.isMusicPlaying()) {
      return pauseGameBgm();
    }
    return playGameBgm();
  }

  // ===== SFX ĐỘC LẬP (tự duck nhạc Landing khi phát SFX) =====
  function toggleSfx() {
    if (!SOUND) return false;
    const next = !SOUND.isSfxEnabled();
    SOUND.setSfxEnabled(next);
    notify();
    return next;
  }

  function playSfx(kind, arg) {
    if (!SOUND || !SOUND.isSfxEnabled()) return;
    if (activeChannel === "landing" && MUSIC && MUSIC.getState().isPlaying && !MUSIC.getState().useFallback) {
      const durationMs = kind === "shake" ? 1700 : kind === "reveal" ? 1200 : 800;
      MUSIC.duck(28, durationMs);
    }
    if (kind === "shake") SOUND.playShake();
    else if (kind === "reveal") SOUND.playReveal(Boolean(arg));
    else if (kind === "success") SOUND.playSuccess();
  }

  // ===== PHẢN ỨNG AN TOÀN 2 CHIỀU =====
  if (MUSIC && typeof MUSIC.onChange === "function") {
    MUSIC.onChange((snap) => {
      if (internalGuard) return;
      if (snap.isPlaying && !snap.useFallback) {
        if (SOUND && SOUND.isMusicPlaying()) {
          pauseGameInternal(true);
        } else if (autoPausedBy === "game") {
          autoPausedBy = null;
        }
        activeChannel = "landing";
      } else if (!snap.isPlaying && activeChannel === "landing") {
        activeChannel = (SOUND && SOUND.isMusicPlaying()) ? "game" : "none";
      }
      notify();
    });
  }

  if (SOUND && typeof SOUND.onMusicStateChange === "function") {
    SOUND.onMusicStateChange((snap) => {
      if (internalGuard) return;
      if (snap.musicPlaying) {
        if (MUSIC && MUSIC.getState().isPlaying && !MUSIC.getState().useFallback) {
          pauseLandingInternal(true);
        } else if (autoPausedBy === "landing") {
          autoPausedBy = null;
        }
        activeChannel = "game";
      } else if (!snap.musicPlaying && activeChannel === "game") {
        activeChannel = (MUSIC && MUSIC.getState().isPlaying && !MUSIC.getState().useFallback) ? "landing" : "none";
      }
      notify();
    });
  }

  return {
    getState,
    onChange,
    playLanding,
    pauseLanding,
    stopLanding,
    toggleLanding,
    selectLandingTrack,
    nextLanding,
    prevLanding,
    setLandingVolume,
    playGameBgm,
    pauseGameBgm,
    toggleGameBgm,
    toggleSfx,
    playSfx
  };
})();
