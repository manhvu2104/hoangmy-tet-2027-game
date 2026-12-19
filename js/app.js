// Logic chính của Minigame "Gieo Quẻ Đinh Mùi 2027 · Hoàng My"
(function () {
  const CFG = window.HOANGMY_CONFIG;
  const PRODUCTS = window.HOANGMY_PRODUCTS || [];
  const FORTUNES = window.HOANGMY_FORTUNES || [];
  const SOUND = window.HOANGMY_SOUND;
  const CARD_GEN = window.HOANGMY_CARD_GEN;

  // ====== STATE ======
  const state = {
    turnsLeft: CFG.defaultTurns,
    isShaking: false,
    currentFortune: null,
    currentPrize: null,
    currentVoucherCode: "",
    selectedNeed: CFG.needOptions[0],
    selectedBasketCode: null,
    sharedBonusGranted: false,
    catalogColor: "all",
    catalogTier: "all",
    catalogQuery: "",
    forceTier: "random",
    forceColor: "random"
  };

  // Load persisted turns & bonus flag
  try {
    const saved = JSON.parse(localStorage.getItem(CFG.storageKeyState) || "null");
    if (saved && typeof saved.turnsLeft === "number") {
      state.turnsLeft = saved.turnsLeft;
      state.sharedBonusGranted = Boolean(saved.sharedBonusGranted);
    }
  } catch (_) {}

  function saveState() {
    try {
      localStorage.setItem(
        CFG.storageKeyState,
        JSON.stringify({
          turnsLeft: state.turnsLeft,
          sharedBonusGranted: state.sharedBonusGranted
        })
      );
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

  // ====== FALLING PETALS ======
  function initPetals() {
    const layer = $("petals-layer");
    const count = 16;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "petal " + (i % 2 === 0 ? "gold" : "blush");
      p.style.left = Math.random() * 100 + "vw";
      const size = 8 + Math.random() * 8;
      p.style.width = size + "px";
      p.style.height = size + "px";
      p.style.animationDuration = 8 + Math.random() * 8 + "s";
      p.style.animationDelay = -Math.random() * 12 + "s";
      layer.appendChild(p);
    }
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

  function generateVoucherCode(prefix) {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `HM27-${prefix}-${num}`;
  }

  function getRecommendedProducts(color, prizeTier) {
    // Ưu tiên cùng màu & cùng phân khúc giá của giải thưởng
    const sameColorSameTier = PRODUCTS.filter(
      (p) => p.color === color && p.tier === prizeTier.recommendedTier
    );
    const sameColor = PRODUCTS.filter((p) => p.color === color);
    const sameTier = PRODUCTS.filter((p) => p.tier === prizeTier.recommendedTier);

    const picks = [];
    const seen = new Set();

    function addFrom(arr, max) {
      // Đa dạng hóa theo nhóm dòng sản phẩm (tránh 3 set giống hệt nhau)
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

  // ====== RENDER PRODUCT CARD ======
  function getThumbGradient(color) {
    switch (color) {
      case "do":
        return "linear-gradient(135deg, #c92a2a 0%, #6e0f12 100%)";
      case "vang":
        return "linear-gradient(135deg, #e5b94e 0%, #9b6e14 100%)";
      case "xanh-duong":
        return "linear-gradient(135deg, #2274a5 0%, #103b5c 100%)";
      case "xanh-la":
        return "linear-gradient(135deg, #2a8c5f 0%, #12452d 100%)";
      case "trang":
        return "linear-gradient(135deg, #9a9186 0%, #5c534a 100%)";
      default:
        return "linear-gradient(135deg, #9e1b1e 0%, #b07d1f 100%)";
    }
  }

  // ====== HOME SHOWCASE ======
  const FEATURED_CODES = [
    "LX01", "LX03", "LX07", "LX11", "LX15", "LX26",
    "LX45", "LX51", "LX78", "LX88", "LX92", "LX109"
  ];

  function renderHomeShowcase() {
    const strip = $("home-showcase-strip");
    if (!strip) return;
    const featured = FEATURED_CODES
      .map((code) => PRODUCTS.find((p) => p.code === code))
      .filter(Boolean);
    strip.innerHTML = "";
    featured.forEach((product) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "showcase-card";
      card.innerHTML = `
        <div class="showcase-photo">
          <img src="${product.image}" alt="${product.title}" loading="lazy" />
          <span class="showcase-badge">${product.code}</span>
        </div>
        <div class="showcase-name">${product.title}</div>
        <div class="showcase-price">${product.priceFormatted}</div>
      `;
      card.addEventListener("click", () => openProductDetail(product));
      strip.appendChild(card);
    });
  }

  function createProductCard(product, compact) {
    const card = document.createElement("div");
    card.className = "product-card" + (state.selectedBasketCode === product.code ? " selected" : "");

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
    const extraTag = product.tags && product.tags[0] ? `<span class="meta-tag">${product.tags[0]}</span>` : `<span class="meta-tag">${product.itemCount} món</span>`;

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
          <button type="button" class="mini-btn primary" data-select="${product.code}">
            ${state.selectedBasketCode === product.code ? "Đã chọn ✓" : "Chọn giỏ"}
          </button>
        </div>
      </div>
    `;

    card.appendChild(thumb);
    card.appendChild(info);

    thumb.addEventListener("click", () => openProductDetail(product));
    card.querySelector("[data-detail]").addEventListener("click", () => openProductDetail(product));
    card.querySelector("[data-select]").addEventListener("click", () => {
      selectBasket(product);
      if (!$("modal-catalog").hidden) closeModal("modal-catalog");
      if (!$("screen-result").classList.contains("active")) {
        showToast(`Đã ghi nhớ mẫu ${product.code}. Gieo quẻ để nhận mã giảm giá nhé!`);
      } else {
        $("claim-section").scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });

    return card;
  }

  function openProductDetail(product) {
    const meta = CFG.colorMeta[product.color] || CFG.colorMeta["da-sac"];
    const itemsHtml = product.items.map((it) => `<li>${it}</li>`).join("");
    const bagNote = product.hasBag ? "✓ Đã bao gồm túi giấy sang trọng" : "Lưu ý: Chưa gồm phí ship & VAT";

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
      <button id="btn-detail-select" class="btn-primary" type="button">CHỌN MẪU ${product.code} NÀY</button>
    `;

    $("btn-detail-select").addEventListener("click", () => {
      selectBasket(product);
      closeModal("modal-product");
      if ($("screen-result").classList.contains("active")) {
        $("claim-section").scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });

    openModal("modal-product");
  }

  function selectBasket(product) {
    state.selectedBasketCode = product.code;
    $("selected-basket-wrap").hidden = false;
    $("selected-basket-text").textContent = `${product.code} · ${product.priceFormatted} — ${product.title}`;
    renderRecommended();
    showToast(`Đã chọn mẫu ${product.code} (${product.priceFormatted})`);
  }

  // ====== RENDER RESULT SCREEN ======
  let currentRecommended = [];

  function renderRecommended() {
    const container = $("recommended-products");
    container.innerHTML = "";
    currentRecommended.forEach((p) => {
      container.appendChild(createProductCard(p, false));
    });
  }

  function renderResult(fortune, prize) {
    state.currentFortune = fortune;
    state.currentPrize = prize;
    state.currentVoucherCode = generateVoucherCode(prize.prefix);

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

    const colorBar = $("res-lucky-color-bar");
    colorBar.style.background = meta.softBg;
    $("res-lucky-swatch").style.background = meta.hex;
    $("res-lucky-label").textContent = `${meta.label} — ${meta.meaning}`;
    $("res-lucky-label").style.color = meta.textHex;

    // Prize box
    $("res-prize-badge").textContent = prize.badge;
    $("res-prize-headline").textContent = prize.headline;
    $("res-prize-desc").textContent = prize.description;
    $("res-voucher-code").textContent = state.currentVoucherCode;
    $("res-prize-condition").textContent = `⏳ ${prize.condition}`;

    // Recommended products
    $("res-recommend-sub").textContent = `Ưu tiên tông ${meta.shortLabel} hợp vía · Từ 112 mẫu Hoàng My`;
    currentRecommended = getRecommendedProducts(fortune.color, prize);
    renderRecommended();

    // Reset form/confirm visibility
    $("claim-section").hidden = false;
    $("confirm-section").hidden = true;
    $("form-error").hidden = true;

    updateTurnsUI();
    switchScreen("screen-result");
  }

  function updateTurnsUI() {
    $("turns-count").textContent = Math.max(0, state.turnsLeft);
    const btn = $("btn-shake");
    if (state.turnsLeft <= 0) {
      btn.querySelector("span").textContent = "ĐÃ HẾT LƯỢT · XEM LẠI QUẺ / TEST";
    } else {
      btn.querySelector("span").textContent = "LẮC ỐNG XĂM · GIEO QUẺ NGAY";
    }
  }

  // ====== TRIGGER SHAKE ======
  function triggerShake(overrideTier, overrideColor) {
    if (state.isShaking) return;

    const isForced = Boolean(overrideTier || overrideColor);
    if (!isForced && state.turnsLeft <= 0) {
      if (state.currentFortune && state.currentPrize) {
        switchScreen("screen-result");
        showToast("Bạn đã dùng hết lượt miễn phí. Chia sẻ hoặc vào ⚙ Test để gieo thêm!");
      } else {
        openModal("modal-test");
      }
      return;
    }

    state.isShaking = true;
    if (!isForced) {
      state.turnsLeft = Math.max(0, state.turnsLeft - 1);
      saveState();
      updateTurnsUI();
    }

    switchScreen("screen-landing");
    const stage = $("tube-stage");
    stage.classList.remove("revealing");
    stage.classList.add("shaking");
    $("tap-hint").textContent = "Đang lắc ống xăm xin lộc Đinh Mùi...";
    $("btn-shake").disabled = true;

    SOUND.playShake();

    const tier = pickPrizeTier(overrideTier || state.forceTier);
    const fortune = pickFortune(overrideColor || state.forceColor);

    setTimeout(() => {
      stage.classList.remove("shaking");
      stage.classList.add("revealing");
      SOUND.playReveal(tier.id === "dai-cat");
    }, 1250);

    setTimeout(() => {
      state.isShaking = false;
      $("btn-shake").disabled = false;
      $("tap-hint").textContent = "Chạm vào ống xăm hoặc bấm nút bên dưới";
      stage.classList.remove("revealing");
      renderResult(fortune, tier);
    }, 1900);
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

  // ====== LEAD FORM SUBMIT (NO OTP) ======
  function handleLeadSubmit(e) {
    e.preventDefault();
    const errEl = $("form-error");
    const name = $("input-name").value.trim();
    const phoneRaw = $("input-phone").value.trim();
    const phoneDigits = phoneRaw.replace(/\D/g, "");

    if (name.length < 2) {
      errEl.textContent = "Vui lòng nhập tên của bạn (ít nhất 2 ký tự).";
      errEl.hidden = false;
      return;
    }
    if (phoneDigits.length < 9 || phoneDigits.length > 11) {
      errEl.textContent = "Vui lòng nhập SĐT/Zalo hợp lệ (9–11 chữ số).";
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;

    const lead = {
      id: Date.now(),
      createdAt: new Date().toLocaleString("vi-VN"),
      name,
      phone: phoneDigits,
      need: state.selectedNeed,
      selectedBasket: state.selectedBasketCode || "",
      fortuneNumber: state.currentFortune ? state.currentFortune.number : "",
      fortuneTitle: state.currentFortune ? state.currentFortune.title : "",
      luckyColor: state.currentFortune ? state.currentFortune.color : "",
      prizeRank: state.currentPrize ? state.currentPrize.rankName : "",
      prizeHeadline: state.currentPrize ? state.currentPrize.headline : "",
      voucherCode: state.currentVoucherCode
    };

    const leads = loadLeads();
    leads.unshift(lead);
    saveLeads(leads);

    // Optional Google Sheet Apps Script webhook
    if (CFG.webhookUrl) {
      fetch(CFG.webhookUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead)
      }).catch(() => {});
    }

    SOUND.playSuccess();

    $("claim-section").hidden = true;
    $("confirm-section").hidden = false;
    $("confirm-voucher-code").textContent = state.currentVoucherCode;
    $("confirm-summary").innerHTML = `Cảm ơn <strong>${name}</strong> (${phoneDigits})!<br/>Ưu đãi <strong>${state.currentPrize.headline}</strong> đã được giữ cho bạn${
      state.selectedBasketCode ? ` với mẫu <strong>${state.selectedBasketCode}</strong>` : ""
    }.`;

    $("confirm-section").scrollIntoView({ behavior: "smooth", block: "center" });
    showToast("🎉 Đã giữ mã lộc thành công (không cần OTP)!");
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

    $("catalog-count").textContent = `Hiển thị ${filtered.length}/${PRODUCTS.length} mẫu thực tế · Chưa gồm ship & VAT`;
    const list = $("catalog-list");
    list.innerHTML = "";
    if (!filtered.length) {
      list.innerHTML = `<div class="empty-note">Không tìm thấy mẫu phù hợp. Thử đổi bộ lọc nhé!</div>`;
      return;
    }
    filtered.forEach((p) => list.appendChild(createProductCard(p, true)));
  }

  // ====== TEST PANEL ======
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
        <td><code>${l.voucherCode}</code><br/>${l.prizeRank}</td>
        <td>${l.selectedBasket || "—"}<br/><span style="color:#6b4e3d;">${l.need}</span></td>
      </tr>`
      )
      .join("");
    wrap.innerHTML = `
      <table class="leads-table">
        <thead><tr><th>Khách</th><th>Mã lộc</th><th>Nhu cầu / Mẫu</th></tr></thead>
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
      "Thoi gian",
      "Ten",
      "SDT",
      "Nhu cau",
      "Ma gio qua",
      "So que",
      "Ten que",
      "Mau hop via",
      "Hang giai",
      "Uu dai",
      "Ma voucher"
    ];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.join(","),
      ...leads.map((l) =>
        [
          l.createdAt,
          l.name,
          l.phone,
          l.need,
          l.selectedBasket,
          l.fortuneNumber,
          l.fortuneTitle,
          l.luckyColor,
          l.prizeRank,
          l.prizeHeadline,
          l.voucherCode
        ]
          .map(esc)
          .join(",")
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

    // Mute toggle
    $("btn-mute").addEventListener("click", () => {
      const m = SOUND.toggleMute();
      $("btn-mute").textContent = m ? "🔇" : "🔊";
      showToast(m ? "Đã tắt âm thanh" : "Đã bật âm thanh");
    });

    // Test panel
    $("btn-test-panel").addEventListener("click", () => {
      renderTestLeads();
      openModal("modal-test");
    });

    $("test-force-tier").addEventListener("change", (e) => {
      state.forceTier = e.target.value;
    });
    $("test-force-color").addEventListener("change", (e) => {
      state.forceColor = e.target.value;
    });

    $("btn-test-draw-now").addEventListener("click", () => {
      const tier = $("test-force-tier").value;
      const color = $("test-force-color").value;
      closeModal("modal-test");
      triggerShake(tier, color);
    });

    $("btn-test-reset-turns").addEventListener("click", () => {
      state.turnsLeft = 3;
      state.sharedBonusGranted = false;
      saveState();
      updateTurnsUI();
      showToast("Đã reset lên 3 lượt chơi để test!");
    });

    $("btn-export-csv").addEventListener("click", exportLeadsCsv);
    $("btn-clear-leads").addEventListener("click", () => {
      saveLeads([]);
      renderTestLeads();
      showToast("Đã xóa toàn bộ lead test.");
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

    // Clear selected basket
    $("btn-clear-basket").addEventListener("click", () => {
      state.selectedBasketCode = null;
      $("selected-basket-wrap").hidden = true;
      renderRecommended();
    });

    // Lead form
    $("lead-form").addEventListener("submit", handleLeadSubmit);

    // Zalo order CTA
    $("btn-zalo-order").addEventListener("click", () => {
      const name = $("input-name").value.trim() || "Mình";
      const basket = state.selectedBasketCode ? `, quan tâm mẫu ${state.selectedBasketCode}` : "";
      const msg = `Chào ${CFG.zaloDisplayName}, ${name} vừa gieo quẻ Tết 2027 trúng mã ${state.currentVoucherCode} (${state.currentPrize.headline})${basket}. Tư vấn giúp mình nhé!`;
      copyText(msg, "Đã copy tin nhắn mẫu! Đang mở Zalo em My...");
      setTimeout(() => {
        window.open(CFG.zaloUrl, "_blank", "noopener,noreferrer");
      }, 450);
    });

    // Share bonus +1 turn
    $("btn-share-bonus").addEventListener("click", () => {
      const caption = `Vừa gieo quẻ Đinh Mùi 2027 của Hoàng My trúng "${state.currentFortune.title}" & ${state.currentPrize.headline}! Ai rảnh lắc thử xem năm nay hợp màu gì nha ${CFG.hashtag}`;
      copyText(caption, "Đã copy caption chia sẻ!");
      if (!state.sharedBonusGranted) {
        state.sharedBonusGranted = true;
        state.turnsLeft += 1;
        saveState();
        updateTurnsUI();
        showToast("🎁 Đã tặng +1 lượt gieo quẻ! Caption đã được copy.");
      }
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
  renderHomeShowcase();
  updateTurnsUI();
  bindEvents();
})();
