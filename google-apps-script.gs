/**
 * Google Apps Script — Nhận Lead & Đơn Hàng từ Minigame Hoàng My Tết 2027
 *
 * HƯỚNG DẪN KÍCH HOẠT (chỉ làm 1 lần, mất ~1 phút):
 * 1. Mở Google Sheet "HOANGMY - Data Khách Hàng & Đơn Hàng Tết 2027".
 * 2. Trên menu chọn: Tiện ích mở rộng (Extensions) → Apps Script.
 * 3. Xóa code mặc định, dán toàn bộ nội dung file này vào rồi bấm Lưu (Ctrl+S).
 * 4. Bấm "Triển khai" (Deploy) → "Tùy chọn triển khai mới" (New deployment):
 *    - Loại: Ứng dụng web (Web app)
 *    - Thực thi với tư cách (Execute as): Tôi (Me)
 *    - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 5. Copy đường link Web App (dạng https://script.google.com/macros/s/.../exec)
 *    và dán vào biến `webhookUrl` trong file `js/config.js`, rồi push lại lên GitHub!
 */

const SHEET_NAME = "Sheet1";

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const data = JSON.parse(raw);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];

    const headers = [
      "Thời gian",
      "Họ tên",
      "SĐT / Zalo",
      "Địa chỉ ship",
      "Nhu cầu",
      "Số quẻ",
      "Tên quẻ",
      "Màu hợp vía",
      "Quà trúng",
      "Mã ưu đãi",
      "Giỏ quà đã chọn",
      "Tạm tính",
      "Giảm giá",
      "Tổng dự kiến",
      "Ghi chú"
    ];

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
    }

    sheet.appendRow([
      data.createdAt || new Date().toLocaleString("vi-VN"),
      data.name || "",
      "'" + (data.phone || ""),
      data.address || "",
      data.need || "",
      data.fortuneNumber || "",
      data.fortuneTitle || "",
      data.luckyColor || "",
      data.prizeSummary || data.prizeHeadline || "",
      data.voucherCode || "",
      data.cartSummary || "",
      data.subtotalFormatted || "0đ",
      data.discountFormatted || "0đ",
      data.totalFormatted || "0đ",
      data.note || ""
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: "HOANGMY Tet 2027 Webhook Ready" }))
    .setMimeType(ContentService.MimeType.JSON);
}
