// Vẽ & tải ảnh PNG "Thẻ Quẻ Đinh Mùi 2027 · Hoàng My" (900x1200) bằng HTML5 Canvas
window.HOANGMY_CARD_GEN = (function () {
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let current = "";
    for (const w of words) {
      const test = current ? current + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawCornerOrnament(ctx, x, y, sx, sy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = "#E5B94E";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(0, 0);
    ctx.lineTo(34, 0);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 26);
    ctx.lineTo(10, 10);
    ctx.lineTo(26, 10);
    ctx.stroke();

    ctx.fillStyle = "#F7DC88";
    ctx.beginPath();
    ctx.arc(10, 10, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  async function generateAndDownload(fortune, prize, voucherCode, colorMeta) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const W = 900;
    const H = 1200;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1. Nền sơn mài đỏ thẫm
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#7C1014");
    bg.addColorStop(0.5, "#9E1B1E");
    bg.addColorStop(1, "#5C0A0D");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Hào quang vàng trung tâm
    const glow = ctx.createRadialGradient(W / 2, 420, 40, W / 2, 420, 480);
    glow.addColorStop(0, "rgba(247, 220, 136, 0.22)");
    glow.addColorStop(1, "rgba(247, 220, 136, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 2. Hoa tiết chấm vàng tinh tế
    ctx.fillStyle = "rgba(247, 220, 136, 0.14)";
    for (let i = 0; i < 48; i++) {
      const px = (i * 197 + 53) % W;
      const py = (i * 311 + 87) % H;
      const pr = 1.5 + (i % 3);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Khung viền kép vàng kim
    ctx.strokeStyle = "#E5B94E";
    ctx.lineWidth = 5;
    roundRect(ctx, 36, 36, W - 72, H - 72, 26);
    ctx.stroke();

    ctx.strokeStyle = "rgba(247, 220, 136, 0.5)";
    ctx.lineWidth = 2;
    roundRect(ctx, 54, 54, W - 108, H - 108, 18);
    ctx.stroke();

    drawCornerOrnament(ctx, 64, 64, 1, 1);
    drawCornerOrnament(ctx, W - 64, 64, -1, 1);
    drawCornerOrnament(ctx, 64, H - 64, 1, -1);
    drawCornerOrnament(ctx, W - 64, H - 64, -1, -1);

    // 4. Header thương hiệu
    ctx.textAlign = "center";
    ctx.fillStyle = "#F7DC88";
    ctx.font = '600 22px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText("TẾT ĐINH MÙI 2027  ·  GIỎ QUÀ TẾT HOÀNG MY", W / 2, 128);

    // Đường kẻ chia
    ctx.strokeStyle = "rgba(247, 220, 136, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(220, 152);
    ctx.lineTo(W - 220, 152);
    ctx.stroke();

    // 5. Huy hiệu Số Quẻ & Hạng Quẻ
    ctx.fillStyle = "#F7DC88";
    roundRect(ctx, W / 2 - 140, 178, 280, 54, 27);
    ctx.fill();

    ctx.fillStyle = "#6E0F12";
    ctx.font = '700 24px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText(`THẺ SỐ ${fortune.number} · ${prize.rankName.toUpperCase()}`, W / 2, 214);

    // 6. Tờ lụa trung tâm (Silk Cream)
    ctx.fillStyle = "#FDF6E7";
    roundRect(ctx, 88, 266, W - 176, 560, 24);
    ctx.fill();

    ctx.strokeStyle = "#D4A33A";
    ctx.lineWidth = 3;
    roundRect(ctx, 102, 280, W - 204, 532, 18);
    ctx.stroke();

    // Tên quẻ
    ctx.fillStyle = "#8C1216";
    ctx.font = '700 54px "Playfair Display", Georgia, serif';
    ctx.fillText(fortune.title, W / 2, 368);

    // Vibe pill
    ctx.fillStyle = colorMeta.softBg;
    roundRect(ctx, W / 2 - 150, 392, 300, 42, 21);
    ctx.fill();
    ctx.fillStyle = colorMeta.textHex;
    ctx.font = '600 20px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText(`✦  ${fortune.vibeTag}  ✦`, W / 2, 420);

    // 4 câu thơ
    ctx.fillStyle = "#2E1A16";
    ctx.font = 'italic 500 32px "Playfair Display", Georgia, serif';
    fortune.poem.forEach((line, idx) => {
      ctx.fillText(line, W / 2, 502 + idx * 54);
    });

    // Đường kẻ mảnh trong thẻ
    ctx.strokeStyle = "rgba(158, 27, 30, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(180, 704);
    ctx.lineTo(W - 180, 704);
    ctx.stroke();

    // Màu sắc may mắn
    ctx.fillStyle = "#6B4E3D";
    ctx.font = '500 22px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText("Màu giỏ quà hợp vía năm 2027:", W / 2, 744);

    ctx.fillStyle = colorMeta.hex;
    ctx.beginPath();
    ctx.arc(W / 2 - 115, 780, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = colorMeta.textHex;
    ctx.font = '700 26px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText(`${colorMeta.label} (${colorMeta.shortLabel})`, W / 2 + 12, 789);

    // 7. Hộp Lộc Thưởng phía dưới
    ctx.fillStyle = "rgba(255, 245, 215, 0.14)";
    roundRect(ctx, 88, 862, W - 176, 178, 22);
    ctx.fill();
    ctx.strokeStyle = "#F7DC88";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 7]);
    roundRect(ctx, 88, 862, W - 176, 178, 22);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#F7DC88";
    ctx.font = '600 21px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText("LỘC ĐẦU XUÂN HOÀNG MY", W / 2, 906);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '800 38px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText(prize.headline, W / 2, 956);

    const condLines = wrapText(ctx, `Mã lộc: ${voucherCode}  ·  Hạn dùng 72 giờ`, 680);
    ctx.fillStyle = "#FDEFC7";
    ctx.font = '600 22px "Be Vietnam Pro", Arial, sans-serif';
    condLines.forEach((ln, i) => ctx.fillText(ln, W / 2, 1002 + i * 28));

    // 8. Footer
    ctx.fillStyle = "rgba(253, 246, 231, 0.85)";
    ctx.font = '500 21px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText(`#GioQuaTetHoangMy  ·  Zalo đặt quà: ${window.HOANGMY_CONFIG.zaloPhone}`, W / 2, 1110);

    // Trigger download
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `the-que-hoang-my-2027-${fortune.number}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return { generateAndDownload };
})();
