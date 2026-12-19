// Hiệu ứng pháo hoa giấy & tia sao vàng rộn ràng (Canvas nhẹ, 60fps)
window.HOANGMY_FX = (function () {
  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = null;

  const COLORS = ["#F7DC88", "#E5B94E", "#FF6B6B", "#FF9AA2", "#FFD166", "#FFFFFF", "#2EC4B6"];

  function ensureCanvas() {
    if (!canvas) {
      canvas = document.getElementById("fx-canvas");
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.id = "fx-canvas";
        document.body.appendChild(canvas);
      }
      ctx = canvas.getContext("2d");
      resize();
      window.addEventListener("resize", resize);
    }
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function startLoop() {
    if (rafId) return;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += p.gravity;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        p.life -= p.decay;

        if (p.life <= 0 || p.y > canvas.height + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.shape === "star") {
          const r = p.size;
          ctx.beginPath();
          for (let s = 0; s < 5; s++) {
            const a = (s * 4 * Math.PI) / 5 - Math.PI / 2;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  function burstConfetti(intensity) {
    ensureCanvas();
    const count = intensity === "high" ? 95 : intensity === "low" ? 36 : 62;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.36;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * (intensity === "high" ? 11 : 8);
      particles.push({
        x: cx + (Math.random() - 0.5) * 90,
        y: cy + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (3 + Math.random() * 4),
        gravity: 0.24 + Math.random() * 0.1,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.28,
        life: 1,
        decay: 0.008 + Math.random() * 0.008,
        color: COLORS[i % COLORS.length],
        shape: i % 4 === 0 ? "star" : i % 3 === 0 ? "circle" : "ribbon"
      });
    }
    startLoop();
  }

  function burstSparklesAt(x, y) {
    ensureCanvas();
    for (let i = 0; i < 28; i++) {
      const angle = (Math.PI * 2 * i) / 28 + Math.random() * 0.2;
      const speed = 2.2 + Math.random() * 5.2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        gravity: 0.08,
        size: 5 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.2,
        life: 1,
        decay: 0.02 + Math.random() * 0.015,
        color: i % 2 === 0 ? "#FFF0BA" : "#E5B94E",
        shape: "star"
      });
    }
    startLoop();
  }

  return { burstConfetti, burstSparklesAt };
})();
