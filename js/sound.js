// Hiệu ứng âm thanh (SFX) + Nhạc Nền Game Xuân vui tai (100% Web Audio API, không cần file MP3 ngoài)
window.HOANGMY_SOUND = (function () {
  let ctx = null;
  let muted = true; // Giữ tương thích ngược cho minigame.html
  let userExplicitlyMuted = false;
  let musicTimer = null;
  let musicPlaying = false;
  let sfxEnabled = true;
  let stepIndex = 0;
  let listeners = [];

  // Nhịp ~128 BPM (mỗi bước 1 nốt móc đơn ~ 0.23s)
  const STEP_MS = 230;

  // Giai điệu ngũ cung xuân rộn ràng (C5, D5, E5, G5, A5, C6) — vui tươi, hào hứng
  // 0 = nghỉ
  const MELODY = [
    // Câu 1: Khai xuân rộn rã
    659.25, 783.99, 880.00, 1046.50,  880.00, 783.99, 659.25, 587.33,
    523.25, 659.25, 783.99, 783.99,   659.25, 587.33, 523.25, 0,
    // Câu 2: Đón lộc ríu rít
    587.33, 659.25, 783.99, 880.00,   1046.50, 880.00, 783.99, 0,
    880.00, 1046.50, 1174.66, 1046.50, 880.00, 783.99, 659.25, 0,
    // Câu 3: Rộn ràng trống phách
    1046.50, 0, 880.00, 783.99,       880.00, 1046.50, 783.99, 659.25,
    587.33, 783.99, 659.25, 587.33,   523.25, 0, 659.25, 783.99,
    // Câu 4: Kết vui đón Tết
    880.00, 880.00, 783.99, 659.25,   587.33, 659.25, 783.99, 0,
    659.25, 587.33, 523.25, 659.25,   523.25, 0, 0, 0
  ];

  // Bè bass ấm (mỗi 4 bước)
  const BASS = [
    130.81, 0, 196.00, 0,  164.81, 0, 196.00, 0,
    130.81, 0, 196.00, 0,  146.83, 0, 196.00, 0,
    146.83, 0, 220.00, 0,  130.81, 0, 196.00, 0,
    174.61, 0, 220.00, 0,  196.00, 0, 196.00, 0,
    130.81, 0, 196.00, 0,  174.61, 0, 220.00, 0,
    146.83, 0, 196.00, 0,  130.81, 0, 196.00, 0,
    174.61, 0, 220.00, 0,  146.83, 0, 196.00, 0,
    130.81, 0, 196.00, 0,  130.81, 0, 0, 0
  ];

  function notifyMusicState() {
    const snap = {
      musicPlaying,
      sfxEnabled,
      muted
    };
    listeners.forEach((fn) => {
      try { fn(snap); } catch (_) {}
    });
  }

  function onMusicStateChange(fn) {
    if (typeof fn === "function") listeners.push(fn);
  }

  function getCtx() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Tiếng đàn tranh / chuông xuân trong trẻo
  function playLeadNote(audio, freq, now) {
    const osc = audio.createOscillator();
    const osc2 = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);

    const g2 = audio.createGain();
    g2.gain.setValueAtTime(0.22, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.068, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.3);
    osc2.stop(now + 0.3);
  }

  // Bè trầm nhẹ giữ nhịp
  function playBassNote(audio, freq, now) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  // Tiếng mõ / phách Tết giòn giã
  function playWoodblock(audio, accent, now) {
    const osc = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(accent ? 920 : 680, now);
    osc.frequency.exponentialRampToValueAtTime(accent ? 520 : 410, now + 0.032);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(accent ? 1200 : 880, now);
    filter.Q.setValueAtTime(5, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.022 : 0.012, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  function tickMusic() {
    if (!musicPlaying || muted) return;
    const audio = getCtx();
    if (!audio) return;
    const now = audio.currentTime;

    const mel = MELODY[stepIndex % MELODY.length];
    const bas = BASS[stepIndex % BASS.length];

    if (mel > 0) playLeadNote(audio, mel, now);
    if (bas > 0) playBassNote(audio, bas, now);

    // Gõ phách mỗi nhịp chẵn, nhấn nhẹ đầu ô nhịp
    if (stepIndex % 2 === 0) {
      playWoodblock(audio, stepIndex % 4 === 0, now);
    }

    stepIndex = (stepIndex + 1) % MELODY.length;
  }

  function startMusic() {
    muted = false;
    userExplicitlyMuted = false;
    const audio = getCtx();
    if (!audio) return false;
    if (musicPlaying) {
      notifyMusicState();
      return true;
    }
    musicPlaying = true;
    tickMusic();
    musicTimer = setInterval(tickMusic, STEP_MS);
    notifyMusicState();
    return true;
  }

  // Tạm dừng nhạc nền game mà giữ nguyên vị trí nhịp (stepIndex)
  function pauseMusic() {
    const wasPlaying = musicPlaying;
    musicPlaying = false;
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    if (wasPlaying) {
      notifyMusicState();
    } else {
      notifyMusicState();
    }
  }

  function stopMusic(manual) {
    musicPlaying = false;
    stepIndex = 0;
    if (manual) {
      muted = true;
      userExplicitlyMuted = true;
    }
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    notifyMusicState();
  }

  function autoStartIfAllowed() {
    if (!userExplicitlyMuted && !musicPlaying) {
      startMusic();
    }
    return musicPlaying;
  }

  function toggleAudio() {
    if (musicPlaying) {
      stopMusic(true);
      return false;
    }
    return startMusic();
  }

  function setSfxEnabled(enabled) {
    sfxEnabled = Boolean(enabled);
    notifyMusicState();
  }

  // ===== SFX (độc lập với nhạc nền game) =====
  function playBambooClick(delaySec, pitchHz, gainLevel) {
    if (!sfxEnabled) return;
    const audio = getCtx();
    if (!audio) return;
    const now = audio.currentTime + delaySec;

    const osc = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(pitchHz, now);
    osc.frequency.exponentialRampToValueAtTime(pitchHz * 0.55, now + 0.055);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(pitchHz * 1.4, now);
    filter.Q.setValueAtTime(4.5, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + 0.075);
  }

  function playShake() {
    if (!sfxEnabled) return;
    const pattern = [
      [0.0, 420, 0.14],
      [0.09, 510, 0.1],
      [0.19, 390, 0.15],
      [0.27, 560, 0.11],
      [0.39, 440, 0.16],
      [0.48, 520, 0.1],
      [0.6, 380, 0.15],
      [0.71, 610, 0.12],
      [0.84, 460, 0.14],
      [0.95, 540, 0.11],
      [1.08, 420, 0.12],
      [1.2, 650, 0.16]
    ];
    pattern.forEach(([t, f, g]) => playBambooClick(t, f, g));
  }

  function playReveal(isJackpot) {
    if (!sfxEnabled) return;
    const audio = getCtx();
    if (!audio) return;
    const notes = isJackpot
      ? [523.25, 659.25, 783.99, 1046.5, 1174.66, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, i) => {
      const now = audio.currentTime + i * 0.085;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = i === notes.length - 1 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(isJackpot ? 0.16 : 0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isJackpot ? 0.9 : 0.65));

      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.95);
    });
  }

  function playSuccess() {
    if (!sfxEnabled) return;
    const audio = getCtx();
    if (!audio) return;
    [587.33, 880, 1174.66].forEach((freq, i) => {
      const now = audio.currentTime + i * 0.07;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    });
  }

  return {
    startMusic,
    pauseMusic,
    stopMusic,
    autoStartIfAllowed,
    toggleAudio,
    setSfxEnabled,
    onMusicStateChange,
    playShake,
    playReveal,
    playSuccess,
    isMusicPlaying: () => musicPlaying,
    isSfxEnabled: () => sfxEnabled,
    isMuted: () => muted
  };
})();
