// Hiệu ứng âm thanh Web Audio API (không cần file MP3 ngoài)
window.HOANGMY_SOUND = (function () {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playBambooClick(delaySec, pitchHz, gainLevel) {
    const audio = ensureCtx();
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
    if (muted) return;
    // Chuỗi tiếng lắc thẻ tre trong ống xăm ~1.3s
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
    const audio = ensureCtx();
    if (!audio) return;
    // Ngũ cung đầu xuân ấm áp (C5 - D5 - E5 - G5 - A5 - C6)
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
      gain.gain.exponentialRampToValueAtTime(isJackpot ? 0.14 : 0.1, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isJackpot ? 0.9 : 0.65));

      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.95);
    });
  }

  function playSuccess() {
    const audio = ensureCtx();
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
    playShake,
    playReveal,
    playSuccess,
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      return muted;
    }
  };
})();
