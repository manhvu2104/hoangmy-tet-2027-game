// Logic chính của Minigame "Gieo Quẻ Đinh Mùi 2027 · Hoàng My" (v5)
(function () {
  const CFG = window.HOANGMY_CONFIG;
  const PRODUCTS = window.HOANGMY_PRODUCTS || [];
  const FORTUNES = window.HOANGMY_FORTUNES || [];
  const SOUND = window.HOANGMY_SOUND;
  const MUSIC = window.HOANGMY_MUSIC;
  const FX = window.HOANGMY_FX;
  const CARD_GEN = window.HOANGMY_CARD_GEN;

  const isTestMode = new URLSearchParams(window.location.search).get("test") === "1";
  const REGEN_MS = (CFG.regenIntervalHours || 4) * 3600 * 1000;
  const MAX_AUTO_TURNS = CFG.maxAutoTurns || 3;

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // ====== STATE ======
  const state = {
    turnsLeft: CFG.defaultTurns || 2,
    lastRegenAt: Date.now(),
    lastDailyDate: "",
    // missionStatus: { [id]: "ready" | "claimed" }
    missionStatus: {},
    isShaking: false,
    currentFortune: null,
    currentPrize: null,
    currentVoucherCode: "",
    currentGreeting: "",
    selectedNeed: CFG.needOptions[0],
    cart: [], // [{ code: "LX01", qty: 1 }, ...]
    musicUserStopped: false,
    catalogColor: "all",
    catalogTier: "all",
    catalogQuery: "",
    forceTier: "random",
    forceColor: "random"
  };

  // Load persisted state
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

  function findProduct(code) {
    return PRODUCTS.find((p) => p.code === code) || null;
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

  // ====== DOM HELPERS ======
  const $ = (id) => document.getElementById(id);

  function showToast(msg, duration = 2600) {
    const el = $("toast");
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

  function switchScreen(screenId) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    $(screenId).classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openModal(id) {
    $(id).hidden = false;
  }

  function closeModal(id) {
    $(id).hidden = true;
  }

  // ====== TURN REGENERATION & MISSIONS ======
  function checkDailyResetAndRegen() {
    let changed = false;
    const today = todayKey();
    if (state.lastDailyDate !== today) {
      state.lastDailyDate = today;
      // Mỗi ngày mới mở lại điểm danh đầu ngày & chia sẻ
      delete state.missionStatus["daily-checkin"];
      delete state.missionStatus["share-game"];
      // Đảm bảo đầu ngày có ít nhất 1 lượt miễn phí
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
      showToast("🎯 Đã hoàn thành nhiệm vụ! Bấm nhận thêm +1 lượt gieo.");
    }
  }

  function claimMission(missionId) {
    const m = (CFG.missions || []).find((x) => x.id === missionId);
    if (!m) return;
    if (state.missionStatus[missionId] === "claimed") return;

    state.missionStatus[missionId] = "claimed";
    state.turnsLeft += m.reward;
    saveState();
    updateTurnsUI();
    updateMissionBadges();
    renderMissions();
    if (FX) FX.burstConfetti("low");
    if (SOUND) SOUND.playSuccess();
    showToast(`🎉 Nhận thành công +${m.reward} lượt gieo quẻ!`);
  }

  function getMissionStats() {
    const list = CFG.missions || [];
    const claimed = list.filter((m) => state.missionStatus[m.id] === "claimed").length;
    const ready = list.filter((m) => state.missionStatus[m.id] === "ready").length;
    const remaining = list.length - claimed;
    return { total: list.length, claimed, ready, remaining };
  }

  function updateMissionBadges() {
    const stats = getMissionStats();
    const badge1 = $("missions-badge");
    const badge2 = $("missions-badge-res");
    const label = stats.ready > 0
      ? `Nhận ${stats.ready} lượt!`
      : stats.remaining > 0
        ? `+${stats.remaining} lượt`
        : "Đã xong ✓";
    if (badge1) badge1.textContent = label;
    if (badge2) badge2.textContent = label;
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
        <button type="button" class="${btnCls}" data-mid="${m.id}" ${st === "claimed" ? "disabled" : ""}>${btnLabel}</button>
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

    if (m.id === "view-product") {
      closeModal("modal-missions");
      renderCatalog();
      openModal("modal-catalog");
      showToast("Bấm vào bất kỳ mẫu giỏ quà nào để xem chi tiết & nhận +1 lượt!");
    } else if (m.id === "add-cart") {
      closeModal("modal-missions");
      renderCatalog();
      openModal("modal-catalog");
      showToast("Bấm '+ Thêm giỏ' trên 1 mẫu bất kỳ để nhận +1 lượt!");
    } else if (m.id === "share-game") {
      const shareText = `Chơi Gieo Quẻ Đinh Mùi 2027 cùng Giỏ Quà Tết Hoàng My — 100% có quà (-50k, -30k, -10k, Freeship Hà Nội, Thiệp Tết)! Chơi ngay: https://hoangmy-tet-2027-game.vercel.app ${CFG.hashtag}`;
      copyText(shareText, "Đã copy link & lời mời chia sẻ!");
      claimMission(m.id);
    } else if (m.id === "visit-zalo") {
      window.open(CFG.zaloUrl, "_blank", "noopener,noreferrer");
      claimMission(m.id);
    }
  }

  // ====== MUSIC PLAYER UI (YouTube IFrame + Fallback) ======
  function renderPlaylist() {
    const box = $("music-playlist");
    if (!box || !MUSIC) return;
    const snap = MUSIC.getState();
    box.innerHTML = "";
    snap.playlist.forEach((track, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track-option" + (idx === snap.currentIndex ? " active" : "");
      btn.innerHTML = `
        <div>
          <span>${idx + 1}. ${track.title}</span>
          <small>${track.artist}</small>
        </div>
        <span>${idx === snap.currentIndex && snap.isPlaying ? "🔊" : "▶"}</span>
      `;
      btn.addEventListener("click", () => {
        state.musicUserStopped = false;
        MUSIC.selectTrack(idx, true);
        $("music-playlist").hidden = true;
        showToast(`🎶 Đang phát: ${track.title}`);
      });
      box.appendChild(btn);
    });
  }

  function syncMusicUI(snap) {
    if (!snap) return;
    $("music-track-title").textContent = snap.useFallback
      ? "Giai điệu Xuân Hoàng My (Nhạc nền)"
      : snap.currentTrack.title;
    $("music-track-artist").textContent = snap.useFallback
      ? "Chế độ dự phòng · Nhạc ngũ cung vui tươi"
      : snap.currentTrack.artist;

    const playBtn = $("btn-music-play");
    const eq = $("eq-bars");
    const topBtn = $("btn-toggle-player");
    if (snap.isPlaying) {
      playBtn.textContent = "⏸";
      eq.classList.add("playing");
      topBtn.classList.add("playing");
    } else {
      playBtn.textContent = "▶";
      eq.classList.remove("playing");
      topBtn.classList.remove("playing");
    }
    renderPlaylist();
  }

  // ====== FALLING PETALS ======
  function initPetals() {
    const layer = $("petals-layer");
    const count = 18;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "petal " + (i % 2 === 0 ? "gold" : "blush");
      p.style.left = Math.random() * 100 + "vw";
      const size = 8 + Math.random() * 9;
      p.style.width = size + "px";
      p.style.height = size + "px";
      p.style.animationDuration = 8 + Math.random() * 8 + "s";
      p.style.animationDelay = -Math.random() * 12 + "s";
      layer.appendChild(p);
    }
  }

  // ====== CART LOGIC & TOTALS ======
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
          discountLabel = `Chưa đủ điều kiện`;
          statusType = "pending";
          statusNote = `Thêm ${formatVnd(remain)} nữa để được trừ ${formatVnd(prize.discountAmount)}!`;
        } else {
          statusType = "pending";
          statusNote = `${prize.condition}`;
        }
      } else if (prize.type === "freeship") {
        statusType = "freeship";
        discountLabel = "Miễn phí ship (Hà Nội)";
        statusNote = `Hoàng My hỗ trợ Freeship nội/ngoại thành Hà Nội khi xác nhận đơn.`;
      } else if (prize.type === "gift") {
        statusType = "gift";
        discountLabel = "Tặng Thiệp mừng năm mới";
        statusNote = `Tặng kèm 01 thiệp chúc Tết in sẵn lời chúc may mắn.`;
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

  function addToCart(code) {
    const prod = findProduct(code);
    if (!prod) return;
    const existing = state.cart.find((it) => it.code === code);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ code, qty: 1 });
    }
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
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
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
    if (!totals.detailedItems.length) {
      container.innerHTML = `
        <div class="cart-empty-box">
          <div>Chưa có giỏ quà nào trong giỏ hàng.</div>
          <button type="button" class="mini-btn primary" data-open-catalog="1">Chọn giỏ quà ngay (128 mẫu)</button>
        </div>
      `;
      const btn = container.querySelector("[data-open-catalog]");
      if (btn) {
        btn.addEventListener("click", () => {
          closeModal("modal-cart");
          renderCatalog();
          openModal("modal-catalog");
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
        <div class="cart-item-thumb">
          <img src="${p.image}" alt="${p.title}" />
        </div>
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
    $("header-cart-count").textContent = totals.itemCount;
    $("inline-cart-count").textContent = totals.itemCount;

    renderCartItemsContainer($("inline-cart-body"), totals, true);

    $("modal-cart-sub").textContent = totals.itemCount
      ? `${totals.itemCount} sản phẩm · Tự trừ ưu đãi quà trúng`
      : "Chọn nhiều mẫu thoải mái từ 128 giỏ quà";
    renderCartItemsContainer($("modal-cart-body"), totals, false);
    $("modal-cart-totals").innerHTML = totals.detailedItems.length ? renderCartTotalsHtml(totals) : "";

    const submitSpan = $("btn-submit-lead").querySelector("span");
    if (submitSpan) {
      submitSpan.textContent = totals.itemCount > 0
        ? `GỬI ĐƠN (${formatVnd(totals.total)}) & NHẬN QUÀ`
        : "XÁC NHẬN NHẬN QUÀ NGAY";
    }

    renderHomeShowcase();
    renderRecommended();
    if (!$("modal-catalog").hidden) renderCatalog();
  }

  // ====== RANDOM DRAW LOGIC ======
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
    if (!msgs.length) return "Chúc mừng năm mới Đinh Mùi 2027 An Khang Thịnh Vượng!";
    return msgs[Math.floor(Math.random() * msgs.length)];
  }

  function generateVoucherCode(prefix) {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `HM27-${prefix}-${num}`;
  }

  function getRecommendedProducts(color, prizeTier) {
    const sameColorSameTier = PRODUCTS.filter(
      (p) => p.color === color && p.tier === prizeTier.recommendedTier
    );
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

    addFrom(sameColorSameTier, 2);
    addFrom(sameColor, 4);
    addFrom(sameTier, 4);
    addFrom(PRODUCTS, 4);
    return picks;
  }

  // ====== RENDER PRODUCT CARDS & SHOWCASE ======
  function getThumbGradient(color) {
    switch (color) {
      case "do": return "linear-gradient(135deg, #c92a2a 0%, #6e0f12 100%)";
      case "vang": return "linear-gradient(135deg, #e5b94e 0%, #9b6e14 100%)";
      case "xanh-duong": return "linear-gradient(135deg, #2274a5 0%, #103b5c 100%)";
      case "xanh-la": return "linear-gradient(135deg, #2a8c5f 0%, #12452d 100%)";
      case "trang": return "linear-gradient(135deg, #9a9186 0%, #5c534a 100%)";
      default: return "linear-gradient(135deg, #9e1b1e 0%, #b07d1f 100%)";
    }
  }

  const FEATURED_CODES = [
    "LX01", "LX03", "LX07", "LX11", "LX15", "LX26",
    "LX45", "LX51", "LX78", "LX88", "LX92", "LX109"
  ];

  function renderHomeShowcase() {
    const strip = $("home-showcase-strip");
    if (!strip) return;
    const featured = FEATURED_CODES.map((code) => findProduct(code)).filter(Boolean);
    strip.innerHTML = "";
    featured.forEach((product) => {
      const qty = getQtyInCart(product.code);
      const card = document.createElement("div");
      card.className = "showcase-card";
      card.innerHTML = `
        <div class="showcase-photo">
          <img src="${product.image}" alt="${product.title}" loading="lazy" />
          <span class="showcase-badge">${product.code}</span>
        </div>
        <div class="showcase-name">${product.title}</div>
        <div class="showcase-add-row">
          <span class="showcase-price">${product.priceFormatted}</span>
          <button type="button" class="showcase-add-btn" data-add="${product.code}">${qty > 0 ? `+1 (${qty})` : "+ Giỏ"}</button>
        </div>
      `;
      card.querySelector(".showcase-photo").addEventListener("click", () => openProductDetail(product));
      card.querySelector(".showcase-name").addEventListener("click", () => openProductDetail(product));
      card.querySelector("[data-add]").addEventListener("click", (e) => {
        e.stopPropagation();
        addToCart(product.code);
      });
      strip.appendChild(card);
    });
  }

  function createProductCard(product, compact) {
    const qty = getQtyInCart(product.code);
    const card = document.createElement("div");
    card.className = "product-card" + (qty > 0 ? " selected" : "");

    const thumb = document.createElement("div");
    thumb.className = "product-thumb" + (product.image ? " has-photo" : "");
    thumb.title = "Bấm để xem ảnh lớn & chi tiết";
    thumb.style.background = getThumbGradient(product.color);

    if (product.image) {
      const img = document.createElement("img");
      img.src = product.image;
      img.alt = product.title;
      img.loading = "lazy";
      thumb.appendChild(img);
    } else {
      thumb.innerHTML = `<span class="thumb-code">${product.code}</span><span class="thumb-cat">${product.category}</span>`;
    }

    const info = document.createElement("div");
    info.className = "product-info";
    const meta = CFG.colorMeta[product.color] || CFG.colorMeta["da-sac"];
    const extraTag = product.tags && product.tags[0]
      ? `<span class="meta-tag">${product.tags[0]}</span>`
      : `<span class="meta-tag">${product.itemCount} món</span>`;

    info.innerHTML = `
      <div class="product-top-row">
        <span class="code-tag">${product.code}</span>
        <span class="meta-tag">${meta.shortLabel}</span>
        ${compact ? "" : extraTag}
      </div>
      <h4 class="product-title">${product.title}</h4>
      <div class="product-bottom-row">
        <span class="product-price">${product.priceFormatted}</span>
        <div class="product-actions">
          <button type="button" class="mini-btn" data-detail="${product.code}">Chi tiết</button>
          <button type="button" class="mini-btn primary" data-add="${product.code}">
            ${qty > 0 ? `+ Thêm (${qty})` : "+ Thêm giỏ"}
          </button>
        </div>
      </div>
    `;

    card.appendChild(thumb);
    card.appendChild(info);

    // Bấm vào bất kỳ đâu trên thẻ (trừ nút "+ Thêm giỏ") đều mở chi tiết sản phẩm nổi lên trên!
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-add]")) return;
      openProductDetail(product);
    });
    card.querySelector("[data-add]").addEventListener("click", (e) => {
      e.stopPropagation();
      addToCart(product.code);
    });

    return card;
  }

  function openProductDetail(product) {
    const meta = CFG.colorMeta[product.color] || CFG.colorMeta["da-sac"];
    const itemsHtml = product.items.map((it) => `<li>${it}</li>`).join("");
    const bagNote = product.hasBag ? "✓ Đã bao gồm túi giấy sang trọng" : "Lưu ý: Chưa gồm phí ship & VAT";
    const qty = getQtyInCart(product.code);

    $("modal-product-body").innerHTML = `
      <div class="detail-photo-frame" style="${product.image ? "" : `background:${getThumbGradient(product.color)}; color:#fff;`}">
        ${product.image ? `<img src="${product.image}" alt="${product.title}" />` : `<div style="text-align:center;"><div style="font-size:28px;font-weight:800;">${product.code}</div><div>${product.category}</div></div>`}
      </div>
      <div class="detail-hero">
        <div class="product-top-row" style="margin-bottom:6px;">
          <span class="code-tag">${product.code}</span>
          <span class="meta-tag">${meta.label}</span>
          <span class="meta-tag">${product.category}</span>
        </div>
        <h4 style="margin:0 0 4px; font-size:16px; line-height:1.35; color:#2b1814;">${product.title}</h4>
        <div class="product-price" style="font-size:19px;">${product.priceFormatted}</div>
      </div>
      <div style="font-size:12px; color:#6b4e3d; margin-bottom:4px; font-weight:700;">Thành phần (${product.itemCount} món):</div>
      <ul class="detail-items-list">${itemsHtml}</ul>
      <div style="font-size:11.5px; color:#6b4e3d; background:#f7ebd2; padding:8px 10px; border-radius:9px; margin-bottom:12px;">
        ${bagNote}<br/>Hỗ trợ giá CTV/Sỉ khi lấy từ 5 set (có thể ghép nhiều mã).
      </div>
      <button id="btn-detail-add" class="btn-primary" type="button">
        ${qty > 0 ? `THÊM 1 SET NỮA (ĐANG CÓ ${qty} TRONG GIỎ)` : `THÊM ${product.code} VÀO GIỎ HÀNG`}
      </button>
    `;

    $("btn-detail-add").addEventListener("click", () => {
      addToCart(product.code);
      closeModal("modal-product");
    });

    markMissionReady("view-product");
    openModal("modal-product");
  }

  // ====== RENDER RESULT SCREEN ======
  let currentRecommended = [];

  function renderRecommended() {
    const container = $("recommended-products");
    if (!container) return;
    container.innerHTML = "";
    currentRecommended.forEach((p) => {
      container.appendChild(createProductCard(p, false));
    });
  }

  function renderResult(fortune, prize) {
    state.currentFortune = fortune;
    state.currentPrize = prize;
    state.currentVoucherCode = generateVoucherCode(prize.prefix);
    state.currentGreeting = prize.type === "gift" ? pickGreeting() : "";

    const meta = CFG.colorMeta[fortune.color] || CFG.colorMeta["do"];

    $("fortune-card").hidden = false;
    $("prize-box").hidden = false;
    $("res-fortune-num").textContent = `THẺ SỐ ${fortune.number}`;
    $("res-fortune-rank").textContent = prize.rankName.toUpperCase();
    $("res-fortune-title").textContent = fortune.title;

    const vibeEl = $("res-vibe-chip");
    vibeEl.textContent = `✦ ${fortune.vibeTag} ✦`;
    vibeEl.style.background = meta.softBg;
    vibeEl.style.color = meta.textHex;

    $("res-fortune-poem").innerHTML = fortune.poem.map((l) => `<p>${l}</p>`).join("");
    $("res-fortune-advice").textContent = fortune.advice;

    const colorBar = $("res-lucky-color-bar");
    colorBar.style.background = meta.softBg;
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

    $("res-recommend-sub").textContent = `Ưu tiên tông ${meta.shortLabel} hợp vía · Từ 128 mẫu Hoàng My`;
    currentRecommended = getRecommendedProducts(fortune.color, prize);
    renderRecommended();

    syncAllCartUI();

    $("claim-section").hidden = false;
    $("confirm-section").hidden = true;
    $("form-error").hidden = true;

    updateTurnsUI();
    updateMissionBadges();
    switchScreen("screen-result");

    if (FX) {
      FX.burstConfetti(prize.id === "giam-50k" ? "high" : "normal");
    }
  }

  function updateTurnsUI() {
    $("turns-count").textContent = Math.max(0, state.turnsLeft);
    const btn = $("btn-shake");
    if (state.turnsLeft <= 0) {
      btn.querySelector("span").textContent = "HẾT LƯỢT · LÀM NHIỆM VỤ NHẬN THÊM";
    } else {
      btn.querySelector("span").textContent = "LẮC ỐNG XĂM · GIEO QUẺ NGAY";
    }
  }

  // ====== TRIGGER SHAKE ======
  function triggerShake(overrideTier, overrideColor) {
    if (state.isShaking) return;

    // Tự bật Nhạc Xuân nếu khách chưa chủ động tắt/dừng
    if (MUSIC && !state.musicUserStopped && !MUSIC.getState().isPlaying) {
      MUSIC.play();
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
      if (state.turnsLeft < MAX_AUTO_TURNS && !state.lastRegenAt) {
        state.lastRegenAt = Date.now();
      }
      saveState();
      updateTurnsUI();
    }

    switchScreen("screen-landing");
    const stage = $("tube-stage");
    stage.classList.remove("revealing");
    stage.classList.add("shaking");
    $("tap-hint").textContent = "Đang lắc ống xăm xin lộc Đinh Mùi...";
    $("btn-shake").disabled = true;

    if (SOUND) SOUND.playShake();

    const tier = pickPrizeTier(overrideTier || state.forceTier);
    const fortune = pickFortune(overrideColor || state.forceColor);

    setTimeout(() => {
      stage.classList.remove("shaking");
      stage.classList.add("revealing");
      if (SOUND) SOUND.playReveal(tier.id === "giam-50k");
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
      renderResult(fortune, tier);
    }, 1920);
  }

  // ====== NEED CHIPS ======
  function initNeedChips() {
    const wrap = $("need-chips");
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

  // ====== LEAD & ORDER FORM SUBMIT (Google Sheet Webhook) ======
  function handleLeadSubmit(e) {
    e.preventDefault();
    const errEl = $("form-error");
    const name = $("input-name").value.trim();
    const phoneRaw = $("input-phone").value.trim();
    const phoneDigits = phoneRaw.replace(/\D/g, "");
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

    if (SOUND) SOUND.playSuccess();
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
        Tổng dự kiến: <strong style="color:#8C1216;font-size:14px;">${formatVnd(totals.total)}</strong>
      `;
    } else {
      orderBox.hidden = true;
    }

    $("confirm-section").scrollIntoView({ behavior: "smooth", block: "center" });
    showToast("🎉 Đã giữ lộc & gửi thông tin thành công!");
  }

  // ====== CATALOG MODAL ======
  function renderCatalog() {
    const q = state.catalogQuery.trim().toLowerCase();
    const filtered = PRODUCTS.filter((p) => {
      if (state.catalogColor !== "all" && p.color !== state.catalogColor) return false;
      if (state.catalogTier !== "all" && p.tier !== state.catalogTier) return false;
      if (q) {
        const hay = `${p.code} ${p.title} ${p.items.join(" ")} ${p.priceFormatted}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    $("catalog-count").textContent = `Hiển thị ${filtered.length}/${PRODUCTS.length} mẫu thực tế · Bấm vào mẫu để xem ảnh lớn`;
    const list = $("catalog-list");
    list.innerHTML = "";
    if (!filtered.length) {
      list.innerHTML = `<div class="empty-note">Không tìm thấy mẫu phù hợp. Thử đổi bộ lọc nhé!</div>`;
      return;
    }
    filtered.forEach((p) => list.appendChild(createProductCard(p, true)));
  }

  // ====== TEST PANEL (chỉ hiện khi ?test=1) ======
  function renderTestLeads() {
    const leads = loadLeads();
    $("test-leads-count").textContent = leads.length;
    const wrap = $("test-leads-wrap");
    if (!leads.length) {
      wrap.innerHTML = `<div class="empty-note">Chưa có lead test nào. Hãy chơi thử và gửi form!</div>`;
      return;
    }
    const rows = leads
      .map(
        (l) => `
      <tr>
        <td><strong>${l.name}</strong><br/><span style="color:#6b4e3d;">${l.phone}</span></td>
        <td><code>${l.voucherCode}</code><br/>${l.prizeHeadline}</td>
        <td>${l.cartSummary || "—"}<br/><span style="color:#6b4e3d;">Tổng: ${l.totalFormatted || "0đ"}</span></td>
      </tr>`
      )
      .join("");
    wrap.innerHTML = `
      <table class="leads-table">
        <thead><tr><th>Khách</th><th>Quà</th><th>Giỏ / Tổng</th></tr></thead>
        <tbody>${rows}</tbody>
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

  // ====== WIRE EVENTS ======
  function bindEvents() {
    $("btn-shake").addEventListener("click", () => triggerShake());
    $("tube-stage").addEventListener("click", () => triggerShake());
    $("tube-stage").addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerShake();
      }
    });

    // Music player controls
    $("btn-toggle-player").addEventListener("click", () => {
      const bar = $("music-bar");
      bar.hidden = !bar.hidden;
    });
    $("btn-music-play").addEventListener("click", () => {
      if (!MUSIC) return;
      const playing = MUSIC.togglePlay();
      state.musicUserStopped = !playing;
      showToast(playing ? `🎶 Đang phát: ${MUSIC.getState().currentTrack.title}` : "⏸ Đã tạm dừng nhạc");
    });
    $("btn-music-stop").addEventListener("click", () => {
      if (!MUSIC) return;
      state.musicUserStopped = true;
      MUSIC.stop();
      showToast("⏹ Đã dừng nhạc Tết");
    });
    $("btn-music-next").addEventListener("click", () => {
      if (!MUSIC) return;
      state.musicUserStopped = false;
      MUSIC.next(true);
      showToast(`⏭ ${MUSIC.getState().currentTrack.title}`);
    });
    $("btn-music-prev").addEventListener("click", () => {
      if (!MUSIC) return;
      state.musicUserStopped = false;
      MUSIC.prev(true);
      showToast(`⏮ ${MUSIC.getState().currentTrack.title}`);
    });
    const togglePlaylist = () => {
      const pl = $("music-playlist");
      pl.hidden = !pl.hidden;
      if (!pl.hidden) renderPlaylist();
    };
    $("btn-music-list").addEventListener("click", togglePlaylist);
    $("btn-toggle-playlist").addEventListener("click", togglePlaylist);

    if (MUSIC) {
      MUSIC.onChange(syncMusicUI);
      syncMusicUI(MUSIC.getState());
    }

    // Missions buttons
    $("btn-open-missions").addEventListener("click", () => {
      renderMissions();
      openModal("modal-missions");
    });
    $("btn-open-missions-res").addEventListener("click", () => {
      renderMissions();
      openModal("modal-missions");
    });
    $("btn-share-bonus").addEventListener("click", () => {
      renderMissions();
      openModal("modal-missions");
    });
    $("btn-missions-back-play").addEventListener("click", () => {
      closeModal("modal-missions");
      switchScreen("screen-landing");
    });

    // Cart buttons
    $("btn-open-cart").addEventListener("click", () => {
      syncAllCartUI();
      openModal("modal-cart");
    });
    $("btn-cart-browse").addEventListener("click", () => {
      closeModal("modal-cart");
      renderCatalog();
      openModal("modal-catalog");
    });
    $("btn-cart-checkout").addEventListener("click", () => {
      closeModal("modal-cart");
      if (!$("screen-result").classList.contains("active")) {
        switchScreen("screen-result");
        if (!state.currentPrize) {
          $("fortune-card").hidden = true;
          $("prize-box").hidden = true;
        }
      }
      $("claim-section").hidden = false;
      $("confirm-section").hidden = true;
      $("claim-section").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("btn-add-more-inline").addEventListener("click", () => {
      renderCatalog();
      openModal("modal-catalog");
    });

    // Test panel — chỉ hiện khi URL có ?test=1
    if (isTestMode) $("btn-test-panel").hidden = false;
    $("btn-test-panel").addEventListener("click", () => {
      renderTestLeads();
      openModal("modal-test");
    });
    $("test-force-tier").addEventListener("change", (e) => { state.forceTier = e.target.value; });
    $("test-force-color").addEventListener("change", (e) => { state.forceColor = e.target.value; });
    $("btn-test-draw-now").addEventListener("click", () => {
      const tier = $("test-force-tier").value;
      const color = $("test-force-color").value;
      closeModal("modal-test");
      triggerShake(tier, color);
    });
    $("btn-test-reset-turns").addEventListener("click", () => {
      state.turnsLeft = 3;
      saveState();
      updateTurnsUI();
      showToast("Đã reset lên 3 lượt chơi!");
    });
    $("btn-export-csv").addEventListener("click", exportLeadsCsv);
    $("btn-clear-leads").addEventListener("click", () => {
      saveLeads([]);
      renderTestLeads();
      showToast("Đã xóa toàn bộ lead cục bộ.");
    });

    // Download fortune card PNG
    $("btn-download-card").addEventListener("click", async () => {
      if (!state.currentFortune || !state.currentPrize) return;
      const meta = CFG.colorMeta[state.currentFortune.color] || CFG.colorMeta["do"];
      await CARD_GEN.generateAndDownload(state.currentFortune, state.currentPrize, state.currentVoucherCode, meta);
      showToast("Đã tải ảnh thẻ quẻ PNG!");
    });

    // Copy voucher
    $("btn-copy-voucher").addEventListener("click", () => {
      copyText(state.currentVoucherCode, `Đã sao chép mã: ${state.currentVoucherCode}`);
    });

    // Lead form
    $("lead-form").addEventListener("submit", handleLeadSubmit);

    // Zalo order CTA
    $("btn-zalo-order").addEventListener("click", () => {
      const name = $("input-name").value.trim() || "Mình";
      const address = $("input-address").value.trim();
      const totals = calculateCartTotals();
      const cartText = totals.itemCount > 0
        ? `\nGiỏ hàng (${totals.itemCount} set): ${totals.cartSummaryText}\nTạm tính: ${formatVnd(totals.subtotal)}\nƯu đãi: ${totals.discountLabel || "Không"}\nTổng dự kiến: ${formatVnd(totals.total)}`
        : "";
      const addrText = address ? `\nĐịa chỉ ship: ${address}` : "";
      const prizeText = state.currentPrize ? state.currentPrize.headline : "";
      const msg = `Chào ${CFG.zaloDisplayName}, ${name} vừa gieo quẻ Tết 2027 trúng mã ${state.currentVoucherCode} (${prizeText}).${cartText}${addrText}\nTư vấn giúp mình nhé!`;
      copyText(msg, "Đã copy tin nhắn đơn hàng! Đang mở Zalo em My...");
      setTimeout(() => {
        window.open(CFG.zaloUrl, "_blank", "noopener,noreferrer");
      }, 450);
    });

    $("btn-play-again").addEventListener("click", () => {
      switchScreen("screen-landing");
    });

    // Open catalog
    $("btn-open-catalog-home").addEventListener("click", () => {
      renderCatalog();
      openModal("modal-catalog");
    });
    $("btn-open-catalog-res").addEventListener("click", () => {
      renderCatalog();
      openModal("modal-catalog");
    });

    // Catalog filters
    $("catalog-search").addEventListener("input", (e) => {
      state.catalogQuery = e.target.value;
      renderCatalog();
    });
    document.querySelectorAll("#catalog-color-filters .filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#catalog-color-filters .filter-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.catalogColor = chip.dataset.color;
        renderCatalog();
      });
    });
    document.querySelectorAll("#catalog-price-filters .filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#catalog-price-filters .filter-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.catalogTier = chip.dataset.tier;
        renderCatalog();
      });
    });

    // Modal close buttons & backdrop click
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });

    // Device shake listener on mobile
    let lastAccel = { x: 0, y: 0, z: 0 };
    let lastShakeTime = 0;
    window.addEventListener("devicemotion", (event) => {
      if (!$("screen-landing").classList.contains("active") || state.isShaking) return;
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
  initNeedChips();
  checkDailyResetAndRegen();
  updateTurnsUI();
  updateMissionBadges();
  syncAllCartUI();
  bindEvents();

  // Cập nhật đồng hồ hồi lượt mỗi giây
  setInterval(checkDailyResetAndRegen, 1000);
})();
