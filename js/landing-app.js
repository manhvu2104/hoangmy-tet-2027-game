// Controller chính cho Landing Page + Minigame tích hợp + Showroom 128 mẫu Hoàng My Tết Đinh Mùi 2027
(function () {
  const CFG = window.HOANGMY_CONFIG;
  const PRODUCTS = window.HOANGMY_PRODUCTS || [];
  const FORTUNES = window.HOANGMY_FORTUNES || [];
  const AUDIO = window.HOANGMY_AUDIO;
  const FX = window.HOANGMY_FX;
  const CARD_GEN = window.HOANGMY_CARD_GEN;

  const isTestMode = new URLSearchParams(window.location.search).get("test") === "1";
  const REGEN_MS = (CFG.regenIntervalHours || 4) * 3600 * 1000;
  const MAX_AUTO_TURNS = CFG.maxAutoTurns || 3;
  const PAGE_SIZE = 16;

  const $ = (id) => document.getElementById(id);

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function formatVnd(amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    return n.toLocaleString("vi-VN") + "đ";
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
  }

  function findProduct(code) {
    return PRODUCTS.find((p) => p.code === code) || null;
  }

  // ====== STATE ======
  const state = {
    turnsLeft: CFG.defaultTurns || 2,
    lastRegenAt: Date.now(),
    lastDailyDate: "",
    missionStatus: {},
    isShaking: false,
    currentFortune: null,
    currentPrize: null,
    currentVoucherCode: "",
    currentGreeting: "",
    selectedNeed: CFG.needOptions[0],
    cart: [],
    gameBgmUserPaused: false,
    showroomColor: "all",
    showroomTier: "all",
    showroomCategory: "all",
    showroomSort: "default",
    showroomQuery: "",
    showroomLimit: PAGE_SIZE,
    forceTier: "random",
    forceColor: "random"
  };

  let currentRecommended = [];

  // Load persisted state (shared keys with minigame.html)
  try {
    const saved = JSON.parse(localStorage.getItem(CFG.storageKeyState) || "null");
    if (saved) {
      if (typeof saved.turnsLeft === "number") state.turnsLeft = saved.turnsLeft;
      if (typeof saved.lastRegenAt === "number") state.lastRegenAt = saved.lastRegenAt;
      if (typeof saved.lastDailyDate === "string") state.lastDailyDate = saved.lastDailyDate;
      if (saved.missionStatus && typeof saved.missionStatus === "object") {
        state.missionStatus = saved.missionStatus;
      }
    }
  } catch (_) {}

  try {
    const savedCart = JSON.parse(localStorage.getItem(CFG.storageKeyCart) || "[]");
    if (Array.isArray(savedCart)) {
      state.cart = savedCart.filter((it) => it && it.code && it.qty > 0 && findProduct(it.code));
    }
  } catch (_) {}

  function saveState() {
    try {
      localStorage.setItem(
        CFG.storageKeyState,
        JSON.stringify({
          turnsLeft: state.turnsLeft,
          lastRegenAt: state.lastRegenAt,
          lastDailyDate: state.lastDailyDate,
          missionStatus: state.missionStatus
        })
      );
    } catch (_) {}
  }

  function saveCart() {
    try {
      localStorage.setItem(CFG.storageKeyCart, JSON.stringify(state.cart));
    } catch (_) {}
  }

  function loadLeads() {
    try {
      return JSON.parse(localStorage.getItem(CFG.storageKeyLeads) || "[]");
    } catch (_) {
      return [];
    }
  }

  function saveLeads(leads) {
    try {
      localStorage.setItem(CFG.storageKeyLeads, JSON.stringify(leads));
    } catch (_) {}
  }

  // ====== UI HELPERS ======
  function showToast(msg, duration = 2700) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), duration);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch (_) {
      showToast("Không sao chép tự động được, vui lòng copy thủ công.");
    }
    document.body.removeChild(ta);
  }

  function openModal(id) {
    const el = $(id);
    if (el) el.hidden = false;
  }

  function closeModal(id) {
    const el = $(id);
    if (el) el.hidden = true;
  }

  function scrollToId(id) {
    const el = $(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ====== FALLING PETALS ======
  function initPetals() {
    const layer = $("petals-layer");
    if (!layer) return;
    const count = window.innerWidth < 680 ? 12 : 20;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "petal " + (i % 2 === 0 ? "gold" : "blush");
      p.style.left = Math.random() * 100 + "vw";
      const size = 8 + Math.random() * 9;
      p.style.width = size + "px";
      p.style.height = size + "px";
      p.style.animationDuration = 9 + Math.random() * 9 + "s";
      p.style.animationDelay = -Math.random() * 12 + "s";
      layer.appendChild(p);
    }
  }

  // ====== COUNTDOWN TO TẾT ĐINH MÙI 2027 ======
  function updateCountdown() {
    const target = new Date(CFG.tetDateIso || "2027-02-06T00:00:00+07:00").getTime();
    const diff = Math.max(0, target - Date.now());
    const days = Math.floor(diff / (24 * 3600 * 1000));
    const hours = Math.floor((diff % (24 * 3600 * 1000)) / (3600 * 1000));
    const mins = Math.floor((diff % (3600 * 1000)) / (60 * 1000));
    const secs = Math.floor((diff % (60 * 1000)) / 1000);

    if ($("countdown-days")) $("countdown-days").textContent = String(days).padStart(2, "0");
    if ($("countdown-hours")) $("countdown-hours").textContent = String(hours).padStart(2, "0");
    if ($("countdown-mins")) $("countdown-mins").textContent = String(mins).padStart(2, "0");
    if ($("countdown-secs")) $("countdown-secs").textContent = String(secs).padStart(2, "0");
  }

  // ====== SCROLL REVEAL & COUNTERS ======
  function initScrollEffects() {
    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );
      reveals.forEach((el) => obs.observe(el));

      const counters = document.querySelectorAll(".counter");
      const cObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const target = Number(el.dataset.target || 0);
            const suffix = el.dataset.suffix || "";
            const start = performance.now();
            const dur = 1100;
            function step(now) {
              const p = Math.min(1, (now - start) / dur);
              const val = Math.round(target * (1 - Math.pow(1 - p, 3)));
              el.textContent = val + suffix;
              if (p < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
            cObs.unobserve(el);
          });
        },
        { threshold: 0.35 }
      );
      counters.forEach((el) => cObs.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add("in-view"));
    }

    // Back-to-top + active nav
    const backBtn = $("btn-back-top");
    const navLinks = Array.from(document.querySelectorAll(".main-nav .nav-link"));
    window.addEventListener(
      "scroll",
      () => {
        if (backBtn) backBtn.hidden = window.scrollY < 480;
        const pos = window.scrollY + 140;
        let currentId = "";
        navLinks.forEach((link) => {
          const href = link.getAttribute("href");
          if (!href || !href.startsWith("#")) return;
          const sec = document.querySelector(href);
          if (sec && sec.offsetTop <= pos) currentId = href;
        });
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === currentId);
        });
      },
      { passive: true }
    );
  }

  // ====== TWO-WAY AUDIO COORDINATOR UI ======
  function renderPlaylist(snap) {
    const box = $("music-playlist");
    if (!box || !snap || !snap.landing) return;
    const lp = snap.landing;
    box.innerHTML = "";
    lp.playlist.forEach((track, idx) => {
      const btn = document.createElement("button");
      const isActive = idx === lp.currentIndex;
      btn.type = "button";
      btn.className = "track-option" + (isActive ? " active" : "");
      btn.innerHTML = `
        <div>
          <span>${idx + 1}. ${track.title} ${track.badge ? `· <em>${track.badge}</em>` : ""}</span>
          <small>${track.artist}</small>
        </div>
        <span>${isActive && lp.isPlaying && !lp.useFallback ? "🔊" : "▶"}</span>
      `;
      btn.addEventListener("click", () => {
        AUDIO.selectLandingTrack(idx);
        box.hidden = true;
        showToast(`🎶 Đang phát: ${track.title} — ${track.artist}`);
      });
      box.appendChild(btn);
    });
  }

  function syncAudioUI(snap) {
    if (!snap || !snap.landing) return;
    const lp = snap.landing;
    const landingPlaying = Boolean(lp.isPlaying && !lp.useFallback);
    const gamePlaying = Boolean(snap.gameBgmPlaying);

    // Floating Landing Music Player
    if ($("music-track-title")) {
      $("music-track-title").textContent = lp.useFallback
        ? "Giai điệu Xuân Hoàng My"
        : lp.currentTrack.title;
    }
    if ($("music-track-artist")) {
      $("music-track-artist").textContent = lp.useFallback
        ? "Nhạc ngũ cung dự phòng"
        : lp.currentTrack.artist;
    }
    if ($("music-track-badge")) {
      $("music-track-badge").textContent = lp.useFallback
        ? "Dự phòng"
        : (lp.currentTrack.badge || "Tết");
    }
    if ($("btn-music-play")) {
      $("btn-music-play").textContent = landingPlaying ? "⏸" : "▶";
    }
    if ($("eq-bars")) {
      $("eq-bars").classList.toggle("playing", landingPlaying);
    }
    if ($("music-autopause-note")) {
      $("music-autopause-note").hidden = !(snap.autoPausedBy === "game" && !landingPlaying && gamePlaying);
    }
    if ($("music-volume")) {
      $("music-volume").value = String(lp.volume || 80);
    }
    if ($("music-volume-val")) {
      $("music-volume-val").textContent = `${lp.volume || 80}%`;
    }

    // Header Music Button
    if ($("btn-header-music")) {
      $("btn-header-music").classList.toggle("playing", landingPlaying);
    }
    if ($("header-music-label")) {
      $("header-music-label").textContent = landingPlaying
        ? lp.currentTrack.title.slice(0, 14) + (lp.currentTrack.title.length > 14 ? "…" : "")
        : gamePlaying
          ? "Nhạc game"
          : "Nhạc Tết";
    }

    // Hero Music Invite
    const inviteBtn = $("btn-hero-play-music");
    const inviteText = $("hero-music-invite-text");
    if (inviteBtn && inviteText) {
      inviteBtn.classList.toggle("playing", landingPlaying);
      if (landingPlaying) {
        inviteText.innerHTML = `Đang phát: <strong>${lp.currentTrack.title}</strong> (${lp.currentTrack.artist}) · Bấm để tạm dừng`;
      } else if (snap.autoPausedBy === "game" && gamePlaying) {
        inviteText.innerHTML = `Nhạc Tết đang tạm dừng vì <strong>nhạc game đang phát</strong> · Bấm để nghe Trúc Nhân`;
      } else {
        inviteText.innerHTML = `Mở nhạc Tết <strong>Trúc Nhân — "Vạn Sự Như Ý"</strong> cho rộn ràng không khí xuân`;
      }
    }

    // Minigame Audio Bar
    const bgmBtn = $("btn-game-bgm");
    const bgmLabel = $("game-bgm-label");
    const sfxBtn = $("btn-game-sfx");
    const sfxLabel = $("game-sfx-label");
    const statusEl = $("game-audio-status");

    if (bgmBtn) bgmBtn.classList.toggle("active", gamePlaying);
    if (bgmLabel) {
      bgmLabel.textContent = gamePlaying
        ? "Đang Phát Nhạc Nền Game · Bấm để dừng"
        : "Bật Nhạc Nền Game (Ngũ Cung Xuân)";
    }
    if (sfxBtn) sfxBtn.classList.toggle("active", snap.sfxEnabled);
    if (sfxLabel) {
      sfxLabel.textContent = snap.sfxEnabled
        ? "Tiếng Lắc Xăm (SFX): Bật"
        : "Tiếng Lắc Xăm (SFX): Tắt";
    }
    if (statusEl) {
      if (gamePlaying) {
        statusEl.textContent = "♫ Đang phát nhạc nền game — nhạc Tết trên Landing Page đã tự động tạm dừng.";
      } else if (snap.autoPausedBy === "landing" && landingPlaying) {
        statusEl.textContent = `⏸ Nhạc game đã tự tạm dừng vì "${lp.currentTrack.title}" đang phát (SFX lắc xăm vẫn nghe rõ).`;
      } else if (landingPlaying) {
        statusEl.textContent = `♪ Đang nghe "${lp.currentTrack.title}" — bấm Bật Nhạc Game sẽ tự động tạm dừng nhạc trang chính.`;
      } else {
        statusEl.textContent = "✦ Khi phát nhạc nền game, nhạc Tết trên Landing Page sẽ tự động tạm dừng (và ngược lại).";
      }
    }

    renderPlaylist(snap);
  }

  // ====== TURN REGENERATION & MISSIONS ======
  function checkDailyResetAndRegen() {
    let changed = false;
    const today = todayKey();
    if (state.lastDailyDate !== today) {
      state.lastDailyDate = today;
      delete state.missionStatus["daily-checkin"];
      delete state.missionStatus["share-game"];
      if (state.turnsLeft < 1) state.turnsLeft = 1;
      changed = true;
    }

    const now = Date.now();
    if (state.turnsLeft < MAX_AUTO_TURNS) {
      const elapsed = now - state.lastRegenAt;
      if (elapsed >= REGEN_MS) {
        const gained = Math.floor(elapsed / REGEN_MS);
        state.turnsLeft = Math.min(MAX_AUTO_TURNS, state.turnsLeft + gained);
        state.lastRegenAt = state.turnsLeft >= MAX_AUTO_TURNS ? now : state.lastRegenAt + gained * REGEN_MS;
        changed = true;
      }
    } else {
      state.lastRegenAt = now;
    }

    if (changed) {
      saveState();
      updateTurnsUI();
      updateMissionBadges();
    }
    updateRegenCountdown();
  }

  function updateRegenCountdown() {
    const el = $("regen-timer");
    const noteEl = $("mission-regen-note");
    if (state.turnsLeft >= MAX_AUTO_TURNS) {
      const txt = `✨ Đã đủ ${state.turnsLeft} lượt sẵn sàng`;
      if (el) el.textContent = txt;
      if (noteEl) noteEl.textContent = txt;
      return;
    }
    const remain = Math.max(0, REGEN_MS - (Date.now() - state.lastRegenAt));
    const txt = `⏳ +1 lượt sau ${formatDuration(remain)}`;
    if (el) el.textContent = txt;
    if (noteEl) noteEl.textContent = txt;
  }

  function markMissionReady(missionId, silent) {
    if (state.missionStatus[missionId] === "claimed" || state.missionStatus[missionId] === "ready") return;
    state.missionStatus[missionId] = "ready";
    saveState();
    updateMissionBadges();
    if (!$("modal-missions").hidden) renderMissions();
    if (!silent) {
      showToast("🎯 Đã hoàn thành nhiệm vụ! Vào Nhiệm vụ nhận +1 lượt gieo.");
    }
  }

  function claimMission(missionId) {
    const m = (CFG.missions || []).find((x) => x.id === missionId);
    if (!m || state.missionStatus[missionId] === "claimed") return;
    state.missionStatus[missionId] = "claimed";
    state.turnsLeft += m.reward;
    saveState();
    updateTurnsUI();
    updateMissionBadges();
    renderMissions();
    if (FX) FX.burstConfetti("low");
    if (AUDIO) AUDIO.playSfx("success");
    showToast(`🎉 Nhận thành công +${m.reward} lượt gieo quẻ!`);
  }

  function getMissionStats() {
    const list = CFG.missions || [];
    const claimed = list.filter((m) => state.missionStatus[m.id] === "claimed").length;
    const ready = list.filter((m) => state.missionStatus[m.id] === "ready").length;
    return { total: list.length, claimed, ready, remaining: list.length - claimed };
  }

  function updateMissionBadges() {
    const stats = getMissionStats();
    const label = stats.ready > 0
      ? `Nhận ${stats.ready} lượt!`
      : stats.remaining > 0
        ? `+${stats.remaining} lượt`
        : "Đã xong ✓";
    if ($("missions-badge")) $("missions-badge").textContent = label;
    if ($("missions-badge-res")) $("missions-badge-res").textContent = label;
  }

  function renderMissions() {
    const listEl = $("missions-list");
    if (!listEl) return;
    const missions = CFG.missions || [];
    const stats = getMissionStats();
    $("mission-progress-text").textContent = `Đã nhận: ${stats.claimed}/${stats.total} nhiệm vụ`;
    $("mission-progress-fill").style.width = `${Math.round((stats.claimed / Math.max(1, stats.total)) * 100)}%`;

    listEl.innerHTML = "";
    missions.forEach((m) => {
      const st = state.missionStatus[m.id] || "todo";
      const card = document.createElement("div");
      card.className = "mission-card" + (st === "claimed" ? " done" : "");

      let btnLabel = "Làm ngay";
      let btnCls = "mission-cta";
      if (st === "claimed") {
        btnLabel = "Đã nhận ✓";
        btnCls = "mission-cta done";
      } else if (st === "ready" || m.type === "daily") {
        btnLabel = `Nhận +${m.reward} lượt`;
        btnCls = "mission-cta claim";
      }

      card.innerHTML = `
        <div class="mission-icon">${m.icon}</div>
        <div class="mission-body">
          <strong>${m.title} (+${m.reward} lượt)</strong>
          <small>${m.desc}</small>
        </div>
        <button type="button" class="${btnCls}" ${st === "claimed" ? "disabled" : ""}>${btnLabel}</button>
      `;

      const btn = card.querySelector("button");
      if (st !== "claimed") {
        btn.addEventListener("click", () => handleMissionClick(m));
      }
      listEl.appendChild(card);
    });
  }

  function handleMissionClick(m) {
    const st = state.missionStatus[m.id] || "todo";
    if (st === "claimed") return;
    if (st === "ready" || m.type === "daily") {
      claimMission(m.id);
      return;
    }
    if (m.id === "view-product" || m.id === "add-cart") {
      closeModal("modal-missions");
      scrollToId("showroom");
      showToast(m.id === "view-product"
        ? "Bấm vào 1 mẫu giỏ quà ở Showroom để nhận +1 lượt!"
        : "Bấm '+ Thêm giỏ' ở 1 mẫu bất kỳ để nhận +1 lượt!");
    } else if (m.id === "share-game") {
      const shareUrl = window.location.protocol.startsWith("http")
        ? window.location.origin + window.location.pathname
        : "https://hoangmy-tet-2027-game.vercel.app";
      const shareText = `Chơi Gieo Quẻ Đinh Mùi 2027 cùng Giỏ Quà Tết Hoàng My — 100% có quà (-50k, -30k, -10k, Freeship Hà Nội, Thiệp Tết) & 128 mẫu giỏ quà ảnh thật! ${shareUrl} ${CFG.hashtag}`;
      copyText(shareText, "Đã copy link & lời mời chia sẻ!");
      claimMission(m.id);
    } else if (m.id === "visit-zalo") {
      window.open(CFG.zaloUrl, "_blank", "noopener,noreferrer");
      claimMission(m.id);
    }
  }

  function updateTurnsUI() {
    if ($("turns-count")) $("turns-count").textContent = Math.max(0, state.turnsLeft);
    const btn = $("btn-shake");
    if (btn && btn.querySelector("span")) {
      btn.querySelector("span").textContent = state.turnsLeft <= 0
        ? "HẾT LƯỢT · LÀM NHIỆM VỤ NHẬN THÊM"
        : "LẮC ỐNG XĂM · GIEO QUẺ NGAY";
    }
  }

  // ====== CART LOGIC ======
  function getQtyInCart(code) {
    const found = state.cart.find((it) => it.code === code);
    return found ? found.qty : 0;
  }

  function calculateCartTotals() {
    let subtotal = 0;
    const detailedItems = [];
    for (const entry of state.cart) {
      const prod = findProduct(entry.code);
      if (!prod) continue;
      const lineTotal = prod.price * entry.qty;
      subtotal += lineTotal;
      detailedItems.push({ ...entry, product: prod, lineTotal });
    }

    let discount = 0;
    let discountLabel = "";
    let statusType = "none";
    let statusNote = "";

    const prize = state.currentPrize;
    if (prize) {
      if (prize.type === "discount") {
        if (subtotal >= prize.minOrder && subtotal > 0) {
          discount = Math.min(prize.discountAmount, subtotal);
          discountLabel = `-${formatVnd(discount)}`;
          statusType = "applied";
          statusNote = `Đã áp dụng mã ${state.currentVoucherCode} (${prize.headline})`;
        } else if (subtotal > 0) {
          const remain = prize.minOrder - subtotal;
          discount = 0;
          discountLabel = "Chưa đủ điều kiện";
          statusType = "pending";
          statusNote = `Thêm ${formatVnd(remain)} nữa để được trừ ${formatVnd(prize.discountAmount)}!`;
        } else {
          statusType = "pending";
          statusNote = prize.condition;
        }
      } else if (prize.type === "freeship") {
        statusType = "freeship";
        discountLabel = "Miễn phí ship (Hà Nội)";
        statusNote = "Hoàng My hỗ trợ Freeship khu vực Hà Nội khi xác nhận đơn.";
      } else if (prize.type === "gift") {
        statusType = "gift";
        discountLabel = "Tặng Thiệp mừng năm mới";
        statusNote = "Tặng kèm 01 thiệp chúc Tết in sẵn lời chúc may mắn.";
      }
    }

    const total = Math.max(0, subtotal - discount);
    const cartSummaryText = detailedItems
      .map((d) => `${d.product.code} x${d.qty} (${formatVnd(d.lineTotal)})`)
      .join(" | ");

    return {
      detailedItems,
      itemCount: detailedItems.reduce((s, d) => s + d.qty, 0),
      subtotal,
      discount,
      total,
      discountLabel,
      statusType,
      statusNote,
      cartSummaryText
    };
  }

  function bounceCartButton() {
    const btn = $("btn-open-cart");
    if (!btn) return;
    btn.classList.remove("cart-bounce");
    void btn.offsetWidth;
    btn.classList.add("cart-bounce");
  }

  function addToCart(code, qtyToAdd = 1) {
    const prod = findProduct(code);
    if (!prod) return;
    const existing = state.cart.find((it) => it.code === code);
    if (existing) existing.qty += qtyToAdd;
    else state.cart.push({ code, qty: qtyToAdd });
    saveCart();
    bounceCartButton();
    syncAllCartUI();
    markMissionReady("add-cart");
    showToast(`🛒 Đã thêm ${prod.code} vào giỏ hàng!`);
  }

  function updateCartQty(code, delta) {
    const idx = state.cart.findIndex((it) => it.code === code);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
    saveCart();
    syncAllCartUI();
  }

  function removeFromCart(code) {
    state.cart = state.cart.filter((it) => it.code !== code);
    saveCart();
    syncAllCartUI();
  }

  function renderCartTotalsHtml(totals) {
    let prizeRow = "";
    if (state.currentPrize) {
      const cls = totals.statusType === "applied" || totals.statusType === "freeship" || totals.statusType === "gift"
        ? "discount"
        : "pending";
      prizeRow = `
        <div class="totals-line ${cls}">
          <span>Ưu đãi (${state.currentPrize.badge})</span>
          <strong>${totals.discountLabel}</strong>
        </div>
      `;
    }
    const shipNote = totals.statusType === "freeship"
      ? "Đã gồm ưu đãi Freeship khu vực Hà Nội."
      : "Giá dự kiến chưa gồm phí ship (nếu ngoài ưu đãi) & VAT.";

    return `
      <div class="cart-totals-box">
        <div class="totals-line">
          <span>Tạm tính (${totals.itemCount} giỏ)</span>
          <strong>${formatVnd(totals.subtotal)}</strong>
        </div>
        ${prizeRow}
        <div class="totals-line grand">
          <span>Tổng tiền dự kiến</span>
          <strong>${formatVnd(totals.total)}</strong>
        </div>
        ${totals.statusNote ? `<p class="totals-note">✦ ${totals.statusNote}</p>` : ""}
        <p class="totals-note">${shipNote}</p>
      </div>
    `;
  }

  function renderCartItemsContainer(container, totals, showTotalsInside) {
    if (!container) return;
    if (!totals.detailedItems.length) {
      container.innerHTML = `
        <div class="cart-empty-box">
          <div>Chưa có giỏ quà nào trong giỏ hàng.</div>
          <button type="button" class="mini-btn primary" data-go-showroom="1">Chọn giỏ quà ngay (128 mẫu)</button>
        </div>
      `;
      const btn = container.querySelector("[data-go-showroom]");
      if (btn) {
        btn.addEventListener("click", () => {
          closeModal("modal-cart");
          scrollToId("showroom");
        });
      }
      return;
    }

    const listEl = document.createElement("div");
    listEl.className = "cart-items-list";
    totals.detailedItems.forEach((entry) => {
      const p = entry.product;
      const row = document.createElement("div");
      row.className = "cart-item-row";
      row.innerHTML = `
        <div class="cart-item-thumb"><img src="${p.image}" alt="${p.title}" loading="lazy" /></div>
        <div class="cart-item-info">
          <div class="cart-item-title">${p.code} · ${p.title}</div>
          <div class="cart-item-meta">${p.priceFormatted} × ${entry.qty} = <strong>${formatVnd(entry.lineTotal)}</strong></div>
        </div>
        <div class="cart-item-controls">
          <div class="qty-stepper">
            <button type="button" data-dec="${p.code}" aria-label="Giảm">−</button>
            <span>${entry.qty}</span>
            <button type="button" data-inc="${p.code}" aria-label="Tăng">+</button>
          </div>
          <button type="button" class="cart-remove-btn" data-rm="${p.code}">Xóa</button>
        </div>
      `;
      row.querySelector(".cart-item-thumb").addEventListener("click", () => openProductDetail(p));
      row.querySelector("[data-dec]").addEventListener("click", () => updateCartQty(p.code, -1));
      row.querySelector("[data-inc]").addEventListener("click", () => updateCartQty(p.code, 1));
      row.querySelector("[data-rm]").addEventListener("click", () => removeFromCart(p.code));
      listEl.appendChild(row);
    });

    container.innerHTML = "";
    container.appendChild(listEl);
    if (showTotalsInside) {
      container.insertAdjacentHTML("beforeend", renderCartTotalsHtml(totals));
    }
  }

  function syncAllCartUI() {
    const totals = calculateCartTotals();
    if ($("header-cart-count")) $("header-cart-count").textContent = totals.itemCount;
    if ($("inline-cart-count")) $("inline-cart-count").textContent = totals.itemCount;
    if ($("header-voucher-dot")) $("header-voucher-dot").hidden = !state.currentPrize;

    renderCartItemsContainer($("inline-cart-body"), totals, true);
    if ($("modal-cart-sub")) {
      $("modal-cart-sub").textContent = totals.itemCount
        ? `${totals.itemCount} sản phẩm · Tự trừ ưu đãi quà trúng`
        : "Chọn nhiều mẫu thoải mái từ 128 giỏ quà";
    }
    renderCartItemsContainer($("modal-cart-body"), totals, false);
    if ($("modal-cart-totals")) {
      $("modal-cart-totals").innerHTML = totals.detailedItems.length ? renderCartTotalsHtml(totals) : "";
    }

    const submitSpan = $("btn-submit-lead")?.querySelector("span");
    if (submitSpan) {
      submitSpan.textContent = totals.itemCount > 0
        ? `GỬI ĐƠN (${formatVnd(totals.total)}) & GIỮ LỘC`
        : "XÁC NHẬN GIỮ LỘC & ĐẶT HÀNG";
    }

    renderSpotlight();
    renderRecommended();
    renderShowroom();
  }

  // ====== PRODUCT CARDS & MODALS ======
  function createProductCard(product, compact) {
    const qty = getQtyInCart(product.code);
    const meta = CFG.colorMeta[product.color] || CFG.colorMeta["da-sac"];
    const isLucky = state.currentFortune && product.color === state.currentFortune.color;

    const card = document.createElement("article");
    card.className = "product-card" + (qty > 0 ? " selected" : "") + (compact ? " compact" : "");
    card.innerHTML = `
      <div class="product-thumb">
        <img src="${product.image}" alt="${product.title}" loading="lazy" />
        <span class="thumb-code-badge">${product.code}</span>
        ${isLucky ? `<span class="thumb-lucky-ribbon">✦ Hợp quẻ</span>` : ""}
        ${product.hasBag && !compact ? `<span class="thumb-bag-badge">✓ Kèm túi giấy</span>` : ""}
      </div>
      <div class="product-info">
        <div class="product-top-row">
          <span class="meta-tag">${meta.shortLabel}</span>
          <span class="meta-tag">${product.itemCount} món</span>
        </div>
        <h4 class="product-title">${product.title}</h4>
        <div class="product-bottom-row">
          <div class="product-price">${product.priceFormatted}</div>
          <div class="product-actions">
            <button type="button" class="mini-btn" data-detail="${product.code}">Chi tiết</button>
            <button type="button" class="mini-btn primary" data-add="${product.code}">
              ${qty > 0 ? `+ Thêm (${qty})` : "+ Thêm giỏ"}
            </button>
          </div>
        </div>
      </div>
    `;

    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-add]")) return;
      openProductDetail(product);
    });
    card.querySelector("[data-add]").addEventListener("click", (e) => {
      e.stopPropagation();
      addToCart(product.code, 1);
    });
    return card;
  }

  function openProductDetail(product) {
    const meta = CFG.colorMeta[product.color] || CFG.colorMeta["da-sac"];
    const itemsHtml = (product.items || []).map((it) => `<li>${it}</li>`).join("");
    const bagNote = product.hasBag ? "✓ Đã bao gồm túi giấy sang trọng" : "Lưu ý: Chưa gồm phí ship & VAT";
    const qty = getQtyInCart(product.code);

    $("modal-product-body").innerHTML = `
      <div class="detail-photo-frame" id="btn-open-lightbox" role="button" tabindex="0" title="Bấm để phóng to ảnh HD 2048px">
        <img src="${product.image}" alt="${product.title}" decoding="async" />
        <span class="detail-zoom-hint">🔍 Bấm ảnh phóng to HD</span>
      </div>
      <div class="detail-hero">
        <div class="product-top-row" style="margin-bottom:6px;">
          <span class="code-tag">${product.code}</span>
          <span class="meta-tag">${meta.label}</span>
          <span class="meta-tag">${product.category}</span>
        </div>
        <h4 style="margin:0 0 4px; font-size:18px; line-height:1.35; color:#2b1814;">${product.title}</h4>
        <div class="product-price" style="font-size:21px; margin-bottom:10px;">${product.priceFormatted}</div>
      </div>
      <div style="font-size:12.5px; color:#6b4e3d; font-weight:700;">Thành phần (${product.itemCount} món):</div>
      <ul class="detail-items-list">${itemsHtml}</ul>
      <div style="font-size:12px; color:#6b4e3d; background:#f7ebd2; padding:10px 12px; border-radius:10px; margin-bottom:14px;">
        ${bagNote}<br/>${CFG.wholesaleNote}
      </div>
      <div class="detail-modal-actions">
        <button id="btn-detail-add" class="btn-primary btn-sm" type="button">
          ${qty > 0 ? `THÊM 1 SET NỮA (ĐANG CÓ ${qty})` : `THÊM ${product.code} VÀO GIỎ`}
        </button>
        <button id="btn-detail-zalo" class="btn-zalo btn-sm" type="button">Zalo hỏi mẫu</button>
      </div>
    `;

    const openLightbox = () => {
      const lbImg = $("lightbox-img");
      const lbCap = $("lightbox-caption");
      if (lbImg) {
        lbImg.src = product.image;
        lbImg.alt = product.title;
      }
      if (lbCap) {
        lbCap.textContent = `${product.code} · ${product.title} (${product.priceFormatted})`;
      }
      openModal("modal-lightbox");
    };
    $("btn-open-lightbox")?.addEventListener("click", openLightbox);
    $("btn-open-lightbox")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox();
      }
    });

    $("btn-detail-add").addEventListener("click", () => {
      addToCart(product.code, 1);
      closeModal("modal-product");
    });
    $("btn-detail-zalo").addEventListener("click", () => {
      const msg = `Chào ${CFG.zaloDisplayName}, mình quan tâm mẫu ${product.code} — ${product.title} (${product.priceFormatted}). Tư vấn giúp mình nhé!`;
      copyText(msg, `Đã copy mã ${product.code}! Đang mở Zalo em My...`);
      setTimeout(() => window.open(CFG.zaloUrl, "_blank", "noopener,noreferrer"), 400);
    });

    markMissionReady("view-product");
    openModal("modal-product");
  }

  // ====== CATEGORIES, SPOTLIGHT & COLOR STORY ======
  function renderCategories() {
    const grid = $("category-grid");
    const select = $("showroom-category-select");
    if (!grid) return;

    const map = new Map();
    PRODUCTS.forEach((p) => {
      if (!map.has(p.category)) {
        map.set(p.category, { name: p.category, count: 0, sample: p });
      }
      map.get(p.category).count += 1;
    });

    const sorted = Array.from(map.values()).sort((a, b) => b.count - a.count);
    grid.innerHTML = "";
    if (select) {
      select.innerHTML = `<option value="all">Tất cả kiểu dáng (${sorted.length})</option>`;
    }

    sorted.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-card";
      btn.innerHTML = `
        <div class="cat-thumb"><img src="${cat.sample.image}" alt="${cat.name}" loading="lazy" /></div>
        <div class="cat-meta">
          <strong>${cat.name}</strong>
          <span>${cat.count} mẫu thực tế →</span>
        </div>
      `;
      btn.addEventListener("click", () => {
        applyShowroomFilter({ category: cat.name, resetOthers: false });
        scrollToId("showroom");
      });
      grid.appendChild(btn);

      if (select) {
        const opt = document.createElement("option");
        opt.value = cat.name;
        opt.textContent = `${cat.name} (${cat.count})`;
        select.appendChild(opt);
      }
    });
  }

  const SPOTLIGHT_CODES = ["LX78", "LX104", "LX106", "LX87", "LX102", "LX01", "LX03", "LX92"];

  function renderSpotlight() {
    const grid = $("spotlight-grid");
    if (!grid) return;
    grid.innerHTML = "";
    SPOTLIGHT_CODES.map((c) => findProduct(c))
      .filter(Boolean)
      .forEach((p) => grid.appendChild(createProductCard(p, false)));
  }

  function renderColorStory() {
    const grid = $("color-story-grid");
    if (!grid) return;
    const keys = [
      { key: "do", desc: "Tượng trưng cho hỷ sự, may mắn và khởi đầu rực rỡ. Rất được ưa chuộng để biếu gia đình, thông gia & khai trương." },
      { key: "vang", desc: "Biểu trưng cho tài lộc, phú quý và sự sung túc. Lý tưởng biếu sếp, người kinh doanh, đối tác làm ăn." },
      { key: "xanh-duong", desc: "Mang vẻ đẹp thanh lịch, đẳng cấp và sự hanh thông. Ghi điểm tinh tế khi biếu khách hàng & đối tác VIP." },
      { key: "xanh-la", desc: "Gợi cảm giác an khang, bình an và dồi dào sức khỏe. Phù hợp nhất để kính biếu ông bà, cha mẹ & người lớn tuổi." }
    ];

    grid.innerHTML = "";
    keys.forEach((item) => {
      const meta = CFG.colorMeta[item.key];
      const count = PRODUCTS.filter((p) => p.color === item.key).length;
      const card = document.createElement("article");
      card.className = "color-story-card reveal";
      card.innerHTML = `
        <div class="cs-orb" style="background:${meta.hex};"></div>
        <h3 style="color:${meta.textHex};">${meta.label}</h3>
        <p class="cs-meaning" style="color:${meta.hex};">${meta.meaning}</p>
        <p class="cs-desc">${item.desc}</p>
        <button type="button" class="cs-btn" style="background:${meta.softBg}; color:${meta.textHex};">
          Xem ${count} mẫu tông ${meta.shortLabel} →
        </button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        applyShowroomFilter({ color: item.key, resetOthers: true });
        scrollToId("showroom");
      });
      grid.appendChild(card);
    });
  }

  // ====== SHOWROOM FILTERING & PAGINATION ======
  function applyShowroomFilter(opts) {
    if (opts.resetOthers) {
      state.showroomColor = "all";
      state.showroomTier = "all";
      state.showroomCategory = "all";
      state.showroomQuery = "";
      if ($("showroom-search")) $("showroom-search").value = "";
    }
    if (opts.color !== undefined) state.showroomColor = opts.color;
    if (opts.tier !== undefined) state.showroomTier = opts.tier;
    if (opts.category !== undefined) state.showroomCategory = opts.category;
    if (opts.sort !== undefined) state.showroomSort = opts.sort;
    state.showroomLimit = PAGE_SIZE;

    // Sync filter chip UI
    document.querySelectorAll("#showroom-color-filters .filter-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.color === state.showroomColor);
    });
    document.querySelectorAll("#showroom-price-filters .filter-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.tier === state.showroomTier);
    });
    if ($("showroom-category-select")) $("showroom-category-select").value = state.showroomCategory;
    if ($("showroom-sort-select")) $("showroom-sort-select").value = state.showroomSort;
    renderShowroom();
  }

  function renderShowroom() {
    const grid = $("showroom-grid");
    if (!grid) return;

    const q = state.showroomQuery.trim().toLowerCase();
    let filtered = PRODUCTS.filter((p) => {
      if (state.showroomColor === "lucky") {
        if (state.currentFortune && p.color !== state.currentFortune.color) return false;
      } else if (state.showroomColor !== "all" && p.color !== state.showroomColor) {
        return false;
      }
      if (state.showroomTier !== "all" && p.tier !== state.showroomTier) return false;
      if (state.showroomCategory !== "all" && p.category !== state.showroomCategory) return false;
      if (q) {
        const hay = `${p.code} ${p.title} ${p.category} ${(p.items || []).join(" ")} ${p.priceFormatted}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.showroomSort === "price-asc") {
      filtered = [...filtered].sort((a, b) => a.price - b.price);
    } else if (state.showroomSort === "price-desc") {
      filtered = [...filtered].sort((a, b) => b.price - a.price);
    } else if (state.showroomSort === "items-desc") {
      filtered = [...filtered].sort((a, b) => b.itemCount - a.itemCount);
    }

    const visible = filtered.slice(0, state.showroomLimit);
    if ($("showroom-count")) {
      $("showroom-count").textContent = filtered.length
        ? `Đang hiển thị ${visible.length} / ${filtered.length} mẫu (Tổng ${PRODUCTS.length} mẫu thực tế)`
        : `Không có mẫu nào khớp bộ lọc`;
    }

    grid.innerHTML = "";
    if (!visible.length) {
      grid.innerHTML = `<div class="empty-note">Không tìm thấy mẫu phù hợp. Bạn thử bấm <strong>“Đặt lại bộ lọc”</strong> nhé!</div>`;
    } else {
      visible.forEach((p) => grid.appendChild(createProductCard(p, false)));
    }

    const pager = $("showroom-pager");
    const moreBtn = $("btn-showroom-more");
    const allBtn = $("btn-showroom-all");
    if (pager && moreBtn && allBtn) {
      const remain = filtered.length - visible.length;
      pager.hidden = remain <= 0;
      if (remain > 0) {
        moreBtn.textContent = `Xem thêm ${Math.min(PAGE_SIZE, remain)} mẫu ↓`;
        allBtn.textContent = `Hiển thị tất cả (${filtered.length})`;
      }
    }
  }

  // ====== MINIGAME DRAW LOGIC ======
  function pickPrizeTier(forcedId) {
    if (forcedId && forcedId !== "random") {
      const found = CFG.prizeTiers.find((t) => t.id === forcedId);
      if (found) return found;
    }
    const r = Math.random() * 100;
    let acc = 0;
    for (const tier of CFG.prizeTiers) {
      acc += tier.probability;
      if (r <= acc) return tier;
    }
    return CFG.prizeTiers[CFG.prizeTiers.length - 1];
  }

  function pickFortune(forcedColor) {
    let pool = FORTUNES;
    if (forcedColor && forcedColor !== "random") {
      const filtered = FORTUNES.filter((f) => f.color === forcedColor);
      if (filtered.length) pool = filtered;
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function pickGreeting() {
    const msgs = CFG.greetingMessages || [];
    return msgs.length
      ? msgs[Math.floor(Math.random() * msgs.length)]
      : "Chúc mừng năm mới Đinh Mùi 2027 An Khang Thịnh Vượng!";
  }

  function generateVoucherCode(prefix) {
    return `HM27-${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function getRecommendedProducts(color, prizeTier) {
    const sameBoth = PRODUCTS.filter((p) => p.color === color && p.tier === prizeTier.recommendedTier);
    const sameColor = PRODUCTS.filter((p) => p.color === color);
    const sameTier = PRODUCTS.filter((p) => p.tier === prizeTier.recommendedTier);
    const picks = [];
    const seen = new Set();
    function addFrom(arr, max) {
      const shuffled = [...arr].sort(() => Math.random() - 0.5);
      for (const item of shuffled) {
        if (picks.length >= max) break;
        if (seen.has(item.code)) continue;
        seen.add(item.code);
        picks.push(item);
      }
    }
    addFrom(sameBoth, 2);
    addFrom(sameColor, 4);
    addFrom(sameTier, 4);
    addFrom(PRODUCTS, 4);
    return picks;
  }

  function renderRecommended() {
    const container = $("recommended-products");
    if (!container) return;
    container.innerHTML = "";
    currentRecommended.forEach((p) => container.appendChild(createProductCard(p, true)));
  }

  function renderGameResult(fortune, prize) {
    state.currentFortune = fortune;
    state.currentPrize = prize;
    state.currentVoucherCode = generateVoucherCode(prize.prefix);
    state.currentGreeting = prize.type === "gift" ? pickGreeting() : "";

    const meta = CFG.colorMeta[fortune.color] || CFG.colorMeta["do"];

    $("res-fortune-num").textContent = `THẺ SỐ ${fortune.number}`;
    $("res-fortune-rank").textContent = prize.rankName.toUpperCase();
    $("res-fortune-title").textContent = fortune.title;

    const vibeEl = $("res-vibe-chip");
    vibeEl.textContent = `✦ ${fortune.vibeTag} ✦`;
    vibeEl.style.background = meta.softBg;
    vibeEl.style.color = meta.textHex;

    $("res-fortune-poem").innerHTML = fortune.poem.map((l) => `<p>${l}</p>`).join("");
    $("res-fortune-advice").textContent = fortune.advice;

    $("res-lucky-color-bar").style.background = meta.softBg;
    $("res-lucky-swatch").style.background = meta.hex;
    $("res-lucky-label").textContent = `${meta.label} — ${meta.meaning}`;
    $("res-lucky-label").style.color = meta.textHex;

    $("res-prize-badge").textContent = prize.badge;
    $("res-prize-headline").textContent = prize.headline;
    $("res-prize-desc").textContent = prize.description;
    $("res-voucher-code").textContent = state.currentVoucherCode;
    $("res-prize-condition").textContent = `⏳ ${prize.condition}`;

    if (prize.type === "gift" && state.currentGreeting) {
      $("res-greeting-box").hidden = false;
      $("res-greeting-text").textContent = `“${state.currentGreeting}”`;
    } else {
      $("res-greeting-box").hidden = true;
    }

    $("res-recommend-sub").textContent = `Ưu tiên tông ${meta.shortLabel} hợp vía · Từ ${PRODUCTS.length} mẫu Hoàng My`;
    currentRecommended = getRecommendedProducts(fortune.color, prize);
    renderRecommended();

    // Show result panels in-place
    $("game-play-panel").hidden = true;
    $("game-result-panel").hidden = false;
    $("game-prizes-panel").hidden = true;
    $("game-recs-panel").hidden = false;

    // Show lucky banner & lucky filter chip in Showroom
    $("lucky-banner").hidden = false;
    $("lucky-banner-text").innerHTML = `🎉 Bạn đang giữ mã lộc <strong>${state.currentVoucherCode}</strong> (${prize.headline}) · Màu hợp vía: <strong>${meta.label}</strong>`;
    const luckyChip = $("btn-chip-lucky");
    if (luckyChip) {
      luckyChip.hidden = false;
      luckyChip.textContent = `✦ Hợp quẻ (${meta.shortLabel})`;
    }

    syncAllCartUI();
    updateTurnsUI();
    updateMissionBadges();

    if (FX) FX.burstConfetti(prize.id === "giam-50k" ? "high" : "normal");
  }

  function showTubeStage() {
    $("game-play-panel").hidden = false;
    $("game-result-panel").hidden = true;
    $("game-prizes-panel").hidden = false;
    $("game-recs-panel").hidden = true;
  }

  function triggerShake(overrideTier, overrideColor) {
    if (state.isShaking) return;

    // Đảm bảo đang ở màn ống xăm
    showTubeStage();

    // Audio logic:
    // - Nếu nhạc Landing Page đang phát: giữ nguyên bài hát (tự ducking nhẹ khi phát SFX)
    // - Nếu chưa có kênh nào phát & khách chưa chủ động tắt nhạc game: bật nhạc nền game
    if (AUDIO) {
      const aState = AUDIO.getState();
      const landingPlaying = aState.landing.isPlaying && !aState.landing.useFallback;
      if (!landingPlaying && !aState.gameBgmPlaying && !state.gameBgmUserPaused) {
        AUDIO.playGameBgm();
      }
    }

    const isForced = Boolean(overrideTier || overrideColor);
    if (!isForced && state.turnsLeft <= 0) {
      renderMissions();
      openModal("modal-missions");
      showToast("🎯 Làm nhiệm vụ hoặc chờ hồi lượt để gieo tiếp nhé!");
      return;
    }

    state.isShaking = true;
    if (!isForced) {
      state.turnsLeft = Math.max(0, state.turnsLeft - 1);
      saveState();
      updateTurnsUI();
    }

    const stage = $("tube-stage");
    stage.classList.remove("revealing");
    stage.classList.add("shaking");
    $("tap-hint").textContent = "Đang lắc ống xăm xin lộc Đinh Mùi...";
    $("btn-shake").disabled = true;

    if (AUDIO) AUDIO.playSfx("shake");

    const tier = pickPrizeTier(overrideTier || state.forceTier);
    const fortune = pickFortune(overrideColor || state.forceColor);

    setTimeout(() => {
      stage.classList.remove("shaking");
      stage.classList.add("revealing");
      if (AUDIO) AUDIO.playSfx("reveal", tier.id === "giam-50k");
      if (FX) {
        const rect = stage.getBoundingClientRect();
        FX.burstSparklesAt(rect.left + rect.width / 2, rect.top + 60);
      }
    }, 1250);

    setTimeout(() => {
      state.isShaking = false;
      $("btn-shake").disabled = false;
      $("tap-hint").textContent = "Chạm vào ống xăm hoặc bấm nút bên dưới";
      stage.classList.remove("revealing");
      renderGameResult(fortune, tier);
    }, 1900);
  }

  // ====== NEED CHIPS & CHECKOUT FORM ======
  function initNeedChips() {
    const wrap = $("need-chips");
    if (!wrap) return;
    wrap.innerHTML = "";
    CFG.needOptions.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "need-chip" + (state.selectedNeed === opt ? " active" : "");
      btn.innerHTML = `<span>${opt}</span><span>${state.selectedNeed === opt ? "✓" : ""}</span>`;
      btn.addEventListener("click", () => {
        state.selectedNeed = opt;
        initNeedChips();
      });
      wrap.appendChild(btn);
    });
  }

  function handleLeadSubmit(e) {
    e.preventDefault();
    const errEl = $("form-error");
    const name = $("input-name").value.trim();
    const phoneDigits = $("input-phone").value.trim().replace(/\D/g, "");
    const address = $("input-address").value.trim();
    const note = $("input-note").value.trim();

    if (name.length < 2) {
      errEl.textContent = "Vui lòng nhập họ và tên của bạn (ít nhất 2 ký tự).";
      errEl.hidden = false;
      return;
    }
    if (phoneDigits.length < 9 || phoneDigits.length > 11) {
      errEl.textContent = "Vui lòng nhập SĐT/Zalo hợp lệ (9–11 chữ số).";
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;

    const totals = calculateCartTotals();
    const prize = state.currentPrize || { rankName: "", headline: "Chưa gieo quẻ" };
    const prizeSummary = state.currentGreeting
      ? `${prize.headline} (Lời chúc: ${state.currentGreeting})`
      : prize.headline;

    const lead = {
      id: Date.now(),
      createdAt: new Date().toLocaleString("vi-VN"),
      name,
      phone: phoneDigits,
      address,
      need: state.selectedNeed,
      note,
      fortuneNumber: state.currentFortune ? state.currentFortune.number : "",
      fortuneTitle: state.currentFortune ? state.currentFortune.title : "",
      luckyColor: state.currentFortune ? (CFG.colorMeta[state.currentFortune.color]?.label || state.currentFortune.color) : "",
      prizeRank: prize.rankName,
      prizeHeadline: prize.headline,
      prizeSummary,
      voucherCode: state.currentVoucherCode || "CHƯA-GIEO-QUẺ",
      cartSummary: totals.cartSummaryText,
      subtotal: totals.subtotal,
      discount: totals.discount,
      total: totals.total,
      subtotalFormatted: formatVnd(totals.subtotal),
      discountFormatted: formatVnd(totals.discount),
      totalFormatted: formatVnd(totals.total)
    };

    const leads = loadLeads();
    leads.unshift(lead);
    saveLeads(leads);

    if (CFG.webhookUrl) {
      fetch(CFG.webhookUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(lead)
      }).catch(() => {});
    }

    if (AUDIO) AUDIO.playSfx("success");
    if (FX) FX.burstConfetti("high");

    $("claim-section").hidden = true;
    $("confirm-section").hidden = false;
    $("confirm-voucher-code").textContent = lead.voucherCode;
    $("confirm-summary").innerHTML = `Cảm ơn <strong>${name}</strong> (${phoneDigits})!<br/>Ưu đãi <strong>${prize.headline}</strong> đã được giữ cho bạn${
      address ? `<br/>Địa chỉ ship: <strong>${address}</strong>` : ""
    }.`;

    const orderBox = $("confirm-order-box");
    if (totals.itemCount > 0) {
      orderBox.hidden = false;
      orderBox.innerHTML = `
        <strong>Đơn dự kiến (${totals.itemCount} giỏ):</strong><br/>
        ${totals.detailedItems.map((d) => `• ${d.product.code} × ${d.qty}: ${formatVnd(d.lineTotal)}`).join("<br/>")}<br/>
        Tạm tính: <strong>${formatVnd(totals.subtotal)}</strong><br/>
        Ưu đãi: <strong>${totals.discountLabel || "Không"}</strong><br/>
        Tổng dự kiến: <strong style="color:#8C1216;font-size:14.5px;">${formatVnd(totals.total)}</strong>
      `;
    } else {
      orderBox.hidden = true;
    }

    showToast("🎉 Đã giữ lộc & gửi đơn thành công!");
  }

  // ====== TEST PANEL (?test=1) ======
  function renderTestLeads() {
    const leads = loadLeads();
    $("test-leads-count").textContent = leads.length;
    const wrap = $("test-leads-wrap");
    if (!leads.length) {
      wrap.innerHTML = `<div class="empty-note">Chưa có lead test nào.</div>`;
      return;
    }
    wrap.innerHTML = `
      <table class="leads-table">
        <thead><tr><th>Khách</th><th>Quà</th><th>Giỏ / Tổng</th></tr></thead>
        <tbody>
          ${leads.map((l) => `
            <tr>
              <td><strong>${l.name}</strong><br/><span style="color:#6b4e3d;">${l.phone}</span></td>
              <td><code>${l.voucherCode}</code><br/>${l.prizeHeadline}</td>
              <td>${l.cartSummary || "—"}<br/><span style="color:#6b4e3d;">Tổng: ${l.totalFormatted || "0đ"}</span></td>
            </tr>`).join("")}
        </tbody>
      </table>
    `;
  }

  function exportLeadsCsv() {
    const leads = loadLeads();
    if (!leads.length) {
      showToast("Chưa có data để xuất CSV.");
      return;
    }
    const headers = [
      "Thoi gian", "Ten", "SDT", "Dia chi", "Nhu cau",
      "So que", "Ten que", "Mau hop via", "Qua trung",
      "Ma uu dai", "Gio qua", "Tam tinh", "Giam gia", "Tong du kien", "Ghi chu"
    ];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.join(","),
      ...leads.map((l) =>
        [
          l.createdAt, l.name, l.phone, l.address, l.need,
          l.fortuneNumber, l.fortuneTitle, l.luckyColor, l.prizeSummary,
          l.voucherCode, l.cartSummary, l.subtotalFormatted, l.discountFormatted,
          l.totalFormatted, l.note
        ].map(esc).join(",")
      )
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hoangmy-tet2027-leads-${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Đã xuất file CSV!");
  }

  // ====== FAQ ACCORDION ======
  function initFaq() {
    document.querySelectorAll("#faq-list .faq-item").forEach((item) => {
      const btn = item.querySelector(".faq-q");
      btn.addEventListener("click", () => {
        const isOpen = item.classList.contains("open");
        document.querySelectorAll("#faq-list .faq-item").forEach((other) => {
          other.classList.remove("open");
          other.querySelector(".faq-q").setAttribute("aria-expanded", "false");
        });
        if (!isOpen) {
          item.classList.add("open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
  }

  // ====== WIRE EVENTS ======
  function bindEvents() {
    // Mobile Menu
    const mobileBtn = $("btn-mobile-menu");
    const mainNav = $("main-nav");
    if (mobileBtn && mainNav) {
      mobileBtn.addEventListener("click", () => {
        const open = mainNav.classList.toggle("open");
        mobileBtn.setAttribute("aria-expanded", String(open));
      });
      mainNav.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          mainNav.classList.remove("open");
          mobileBtn.setAttribute("aria-expanded", "false");
        });
      });
    }

    // Hero spotlight cards
    document.querySelectorAll("[data-open-code]").forEach((el) => {
      el.addEventListener("click", () => {
        const p = findProduct(el.dataset.openCode);
        if (p) openProductDetail(p);
      });
    });

    // Need cards
    document.querySelectorAll("[data-need-action]").forEach((card) => {
      card.addEventListener("click", () => {
        const action = card.dataset.needAction;
        if (action === "family") {
          applyShowroomFilter({ tier: "pho-thong", resetOthers: true });
          scrollToId("showroom");
        } else if (action === "vip") {
          applyShowroomFilter({ tier: "cao-cap", resetOthers: true });
          scrollToId("showroom");
        } else {
          scrollToId("wholesale");
        }
      });
    });

    // Two-way Audio Controls
    if (AUDIO) {
      AUDIO.onChange(syncAudioUI);
      syncAudioUI(AUDIO.getState());

      $("btn-header-music")?.addEventListener("click", () => {
        const st = AUDIO.toggleLanding();
        showToast(st.activeChannel === "landing"
          ? `🎶 Đang phát: ${st.landing.currentTrack.title}`
          : "⏸ Đã tạm dừng nhạc Tết");
      });

      $("btn-hero-play-music")?.addEventListener("click", () => {
        const st = AUDIO.toggleLanding();
        showToast(st.activeChannel === "landing"
          ? `🎶 Đang phát: ${st.landing.currentTrack.title} — ${st.landing.currentTrack.artist}`
          : "⏸ Đã tạm dừng nhạc Tết");
      });

      $("btn-music-play")?.addEventListener("click", () => {
        const st = AUDIO.toggleLanding();
        showToast(st.activeChannel === "landing"
          ? `🎶 Đang phát: ${st.landing.currentTrack.title}`
          : "⏸ Đã tạm dừng nhạc Tết");
      });

      $("btn-music-stop")?.addEventListener("click", () => {
        AUDIO.stopLanding();
        showToast("⏹ Đã dừng nhạc Tết");
      });

      $("btn-music-next")?.addEventListener("click", () => {
        const st = AUDIO.nextLanding();
        showToast(`⏭ ${st.landing.currentTrack.title}`);
      });

      $("btn-music-prev")?.addEventListener("click", () => {
        const st = AUDIO.prevLanding();
        showToast(`⏮ ${st.landing.currentTrack.title}`);
      });

      $("music-volume")?.addEventListener("input", (e) => {
        AUDIO.setLandingVolume(e.target.value);
      });

      const togglePlaylist = () => {
        const pl = $("music-playlist");
        if (!pl) return;
        pl.hidden = !pl.hidden;
        if (!pl.hidden) renderPlaylist(AUDIO.getState());
      };
      $("btn-music-list")?.addEventListener("click", togglePlaylist);
      $("btn-toggle-playlist")?.addEventListener("click", togglePlaylist);

      $("btn-fm-collapse")?.addEventListener("click", () => {
        $("floating-music")?.classList.add("collapsed");
        $("music-playlist").hidden = true;
      });
      $("btn-fm-expand")?.addEventListener("click", () => {
        const fm = $("floating-music");
        if (fm?.classList.contains("collapsed")) {
          fm.classList.remove("collapsed");
        } else {
          AUDIO.toggleLanding();
        }
      });

      // Minigame dedicated Audio Bar
      $("btn-game-bgm")?.addEventListener("click", () => {
        const st = AUDIO.toggleGameBgm();
        state.gameBgmUserPaused = !st.gameBgmPlaying;
        if (st.gameBgmPlaying) {
          showToast(st.autoPausedBy === "game"
            ? "🏮 Đang phát nhạc game — đã tự pause nhạc Tết trang chính"
            : "🏮 Đang phát nhạc nền game (Ngũ Cung Xuân)");
        } else {
          showToast("⏸ Đã tạm dừng nhạc nền game");
        }
      });

      $("btn-game-sfx")?.addEventListener("click", () => {
        const enabled = AUDIO.toggleSfx();
        showToast(enabled ? "🔔 Đã bật tiếng lắc xăm (SFX)" : "🔕 Đã tắt tiếng lắc xăm (SFX)");
      });
    }

    // Minigame controls
    $("btn-shake")?.addEventListener("click", () => triggerShake());
    $("tube-stage")?.addEventListener("click", () => triggerShake());
    $("tube-stage")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerShake();
      }
    });
    $("btn-shake-again")?.addEventListener("click", showTubeStage);

    $("btn-download-card")?.addEventListener("click", async () => {
      if (!state.currentFortune || !state.currentPrize) return;
      const meta = CFG.colorMeta[state.currentFortune.color] || CFG.colorMeta["do"];
      await CARD_GEN.generateAndDownload(state.currentFortune, state.currentPrize, state.currentVoucherCode, meta);
      showToast("Đã tải ảnh thẻ quẻ PNG!");
    });

    $("btn-copy-voucher")?.addEventListener("click", () => {
      copyText(state.currentVoucherCode, `Đã sao chép mã: ${state.currentVoucherCode}`);
    });

    const filterLuckyHandler = () => {
      if (!state.currentFortune) return;
      applyShowroomFilter({ color: "lucky", resetOthers: true });
      scrollToId("showroom");
    };
    $("btn-filter-lucky-showroom")?.addEventListener("click", filterLuckyHandler);
    $("btn-banner-filter")?.addEventListener("click", filterLuckyHandler);

    // Missions buttons
    $("btn-open-missions")?.addEventListener("click", () => { renderMissions(); openModal("modal-missions"); });
    $("btn-open-missions-res")?.addEventListener("click", () => { renderMissions(); openModal("modal-missions"); });
    $("btn-share-bonus")?.addEventListener("click", () => { renderMissions(); openModal("modal-missions"); });
    $("btn-missions-back-play")?.addEventListener("click", () => {
      closeModal("modal-missions");
      scrollToId("minigame");
    });

    // Showroom filters
    $("showroom-search")?.addEventListener("input", (e) => {
      state.showroomQuery = e.target.value;
      state.showroomLimit = PAGE_SIZE;
      renderShowroom();
    });
    $("showroom-category-select")?.addEventListener("change", (e) => {
      state.showroomCategory = e.target.value;
      state.showroomLimit = PAGE_SIZE;
      renderShowroom();
    });
    $("showroom-sort-select")?.addEventListener("change", (e) => {
      state.showroomSort = e.target.value;
      state.showroomLimit = PAGE_SIZE;
      renderShowroom();
    });
    document.querySelectorAll("#showroom-price-filters .filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        applyShowroomFilter({ tier: chip.dataset.tier });
      });
    });
    document.querySelectorAll("#showroom-color-filters .filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        applyShowroomFilter({ color: chip.dataset.color });
      });
    });
    $("btn-reset-filters")?.addEventListener("click", () => {
      applyShowroomFilter({ resetOthers: true, sort: "default" });
    });
    $("btn-showroom-more")?.addEventListener("click", () => {
      state.showroomLimit += PAGE_SIZE;
      renderShowroom();
    });
    $("btn-showroom-all")?.addEventListener("click", () => {
      state.showroomLimit = PRODUCTS.length;
      renderShowroom();
    });

    // Wholesale Zalo CTA
    $("btn-wholesale-zalo")?.addEventListener("click", () => {
      const msg = `Chào ${CFG.zaloDisplayName}, mình muốn hỏi báo giá sỉ / chiết khấu giỏ quà Tết Hoàng My 2027 (từ 5 set trở lên). Tư vấn giúp mình nhé!`;
      copyText(msg, "Đã copy tin nhắn hỏi giá sỉ! Đang mở Zalo em My...");
      setTimeout(() => window.open(CFG.zaloUrl, "_blank", "noopener,noreferrer"), 400);
    });

    // Cart Drawer
    $("btn-open-cart")?.addEventListener("click", () => {
      syncAllCartUI();
      openModal("modal-cart");
    });
    $("btn-cart-browse")?.addEventListener("click", () => {
      closeModal("modal-cart");
      scrollToId("showroom");
    });
    $("btn-cart-checkout")?.addEventListener("click", () => {
      closeModal("modal-cart");
      $("claim-section").hidden = false;
      $("confirm-section").hidden = true;
      scrollToId("checkout");
    });

    // Lead form & confirmation
    $("lead-form")?.addEventListener("submit", handleLeadSubmit);
    $("btn-new-order")?.addEventListener("click", () => {
      $("claim-section").hidden = false;
      $("confirm-section").hidden = true;
    });
    $("btn-zalo-order")?.addEventListener("click", () => {
      const name = $("input-name").value.trim() || "Mình";
      const address = $("input-address").value.trim();
      const totals = calculateCartTotals();
      const cartText = totals.itemCount > 0
        ? `\nGiỏ hàng (${totals.itemCount} set): ${totals.cartSummaryText}\nTạm tính: ${formatVnd(totals.subtotal)}\nƯu đãi: ${totals.discountLabel || "Không"}\nTổng dự kiến: ${formatVnd(totals.total)}`
        : "";
      const addrText = address ? `\nĐịa chỉ ship: ${address}` : "";
      const prizeText = state.currentPrize ? state.currentPrize.headline : "Chưa gieo quẻ";
      const codeText = state.currentVoucherCode || "CHƯA-GIEO-QUẺ";
      const msg = `Chào ${CFG.zaloDisplayName}, ${name} đặt Giỏ Quà Tết Hoàng My 2027 (Mã lộc: ${codeText} — ${prizeText}).${cartText}${addrText}\nTư vấn giúp mình nhé!`;
      copyText(msg, "Đã copy đơn hàng! Đang mở Zalo em My...");
      setTimeout(() => window.open(CFG.zaloUrl, "_blank", "noopener,noreferrer"), 420);
    });

    // Back to top
    $("btn-back-top")?.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // QA Test Panel (?test=1)
    if (isTestMode && $("btn-test-panel")) $("btn-test-panel").hidden = false;
    $("btn-test-panel")?.addEventListener("click", () => {
      renderTestLeads();
      openModal("modal-test");
    });
    $("test-force-tier")?.addEventListener("change", (e) => { state.forceTier = e.target.value; });
    $("test-force-color")?.addEventListener("change", (e) => { state.forceColor = e.target.value; });
    $("btn-test-draw-now")?.addEventListener("click", () => {
      const tier = $("test-force-tier").value;
      const color = $("test-force-color").value;
      closeModal("modal-test");
      scrollToId("minigame");
      triggerShake(tier, color);
    });
    $("btn-test-reset-turns")?.addEventListener("click", () => {
      state.turnsLeft = 3;
      saveState();
      updateTurnsUI();
      showToast("Đã reset lên 3 lượt chơi!");
    });
    $("btn-export-csv")?.addEventListener("click", exportLeadsCsv);
    $("btn-clear-leads")?.addEventListener("click", () => {
      saveLeads([]);
      renderTestLeads();
      showToast("Đã xóa toàn bộ lead cục bộ.");
    });

    // Close modals
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if ($("modal-lightbox") && !$("modal-lightbox").hidden) {
        closeModal("modal-lightbox");
      } else if ($("modal-product") && !$("modal-product").hidden) {
        closeModal("modal-product");
      } else if ($("modal-cart") && !$("modal-cart").hidden) {
        closeModal("modal-cart");
      } else if ($("modal-missions") && !$("modal-missions").hidden) {
        closeModal("modal-missions");
      } else if ($("modal-test") && !$("modal-test").hidden) {
        closeModal("modal-test");
      }
    });

    // Mobile device shake inside minigame viewport
    let lastAccel = { x: 0, y: 0, z: 0 };
    let lastShakeTime = 0;
    window.addEventListener("devicemotion", (event) => {
      if (state.isShaking || $("game-play-panel").hidden) return;
      const mg = $("minigame");
      if (!mg) return;
      const rect = mg.getBoundingClientRect();
      if (rect.bottom < 120 || rect.top > window.innerHeight - 120) return;
      const a = event.accelerationIncludingGravity;
      if (!a) return;
      const delta =
        Math.abs(a.x - lastAccel.x) +
        Math.abs(a.y - lastAccel.y) +
        Math.abs(a.z - lastAccel.z);
      lastAccel = { x: a.x || 0, y: a.y || 0, z: a.z || 0 };
      const now = Date.now();
      if (delta > 32 && now - lastShakeTime > 2000) {
        lastShakeTime = now;
        triggerShake();
      }
    });
  }

  // ====== INIT ======
  initPetals();
  updateCountdown();
  setInterval(updateCountdown, 1000);
  renderCategories();
  renderColorStory();
  initNeedChips();
  initFaq();
  checkDailyResetAndRegen();
  updateTurnsUI();
  updateMissionBadges();
  syncAllCartUI();
  bindEvents();
  initScrollEffects();
  setInterval(checkDailyResetAndRegen, 1000);
})();
