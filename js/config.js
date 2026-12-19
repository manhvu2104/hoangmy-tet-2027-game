// Cấu hình thương hiệu & cơ cấu giải thưởng — Hoàng My Tết Đinh Mùi 2027
window.HOANGMY_CONFIG = {
  brandName: "Hoàng My",
  campaignTitle: "Gieo Quẻ Đinh Mùi 2027",
  campaignSubtitle: "Rước lộc đầu năm · Chọn giỏ quà hợp vía",
  year: 2027,
  zaloPhone: "0988845493",
  zaloDisplayName: "em My",
  zaloUrl: "https://zalo.me/0988845493",
  hashtag: "#GioQuaTetHoangMy",
  voucherValidityHours: 72,
  storageKeyLeads: "hoangmy_tet2027_leads",
  storageKeyState: "hoangmy_tet2027_state",
  // Để trống khi test nội bộ. Khi chạy thật, dán URL Web App của Google Apps Script vào đây để tự đổ data về Google Sheet.
  webhookUrl: "",
  defaultTurns: 1,
  needOptions: [
    "Biếu gia đình / Người thân",
    "Biếu Sếp / Đối tác VIP",
    "Mua sỉ / CTV từ 5 set"
  ],
  colorMeta: {
    "do": {
      label: "Đỏ Chu Sa",
      shortLabel: "Đỏ",
      hex: "#B82025",
      softBg: "#FDECEC",
      textHex: "#8C1216",
      meaning: "Hỷ sự · Đắc lộc · Khởi đầu rực rỡ"
    },
    "vang": {
      label: "Vàng Hoàng Kim",
      shortLabel: "Vàng",
      hex: "#C99214",
      softBg: "#FDF5DD",
      textHex: "#8A6100",
      meaning: "Phú quý · Sung túc · Tiền tài viên mãn"
    },
    "xanh-duong": {
      label: "Xanh Lam Ngọc",
      shortLabel: "Xanh dương",
      hex: "#1B5E8A",
      softBg: "#E8F3FA",
      textHex: "#124262",
      meaning: "Hanh thông · Đẳng cấp · Vững vàng sự nghiệp"
    },
    "xanh-la": {
      label: "Xanh Ngọc Bích",
      shortLabel: "Xanh lá",
      hex: "#1F6F4A",
      softBg: "#E7F5EE",
      textHex: "#144F33",
      meaning: "An khang · Sức khỏe · Xuân mới bình an"
    },
    "trang": {
      label: "Trắng Sứ",
      shortLabel: "Trắng",
      hex: "#7A7267",
      softBg: "#F3F1ED",
      textHex: "#4E473E",
      meaning: "Thanh lịch · Tinh tế"
    },
    "da-sac": {
      label: "Phối Sắc Tết",
      shortLabel: "Phối màu",
      hex: "#9E1B1E",
      softBg: "#FAF0E1",
      textHex: "#6E0F12",
      meaning: "Trọn vẹn · Sang trọng"
    }
  },
  // Tỷ lệ tổng = 100
  prizeTiers: [
    {
      id: "dai-cat",
      prefix: "DC",
      rankName: "Quẻ Đại Cát",
      badge: "GIẢI ĐẶC BIỆT · 0Đ",
      probability: 2,
      headline: "TẶNG 01 SET QUÀ TẾT 0Đ",
      description: "Tặng miễn phí Set 5 món LX88 (450.000đ) hoặc Xách Mica HPNY LX92–94 (490.000đ)",
      condition: "Áp dụng cho khách xác nhận thông tin trong 72 giờ",
      minOrder: 0,
      recommendedTier: "chu-luc",
      accentColor: "#F5C451"
    },
    {
      id: "phu-quy",
      prefix: "PQ",
      rankName: "Quẻ Phú Quý",
      badge: "VOUCHER VIP",
      probability: 15,
      headline: "GIẢM NGAY 150.000Đ",
      description: "Voucher giảm 150.000đ cho đơn từ 1.290.000đ (nhóm Giỏ mica cao cấp, Hộp Chivas/Ballantine's, Vali VIP)",
      condition: "Hiệu lực 72 giờ · Áp dụng 01 mã/đơn",
      minOrder: 1290000,
      recommendedTier: "cao-cap",
      accentColor: "#E5B94E"
    },
    {
      id: "an-khang",
      prefix: "AK",
      rankName: "Quẻ An Khang",
      badge: "ƯU ĐÃI CHỦ LỰC",
      probability: 35,
      headline: "GIẢM NGAY 50.000Đ",
      description: "Voucher giảm 50.000đ cho đơn từ 690.000đ (Set Thuyền, Vali gỗ, Giỏ Hạc, Trụ Hồ Lô, Set Quạt)",
      condition: "Hiệu lực 72 giờ · Áp dụng 01 mã/đơn",
      minOrder: 690000,
      recommendedTier: "chu-luc",
      accentColor: "#E5B94E"
    },
    {
      id: "cat-tuong",
      prefix: "CT",
      rankName: "Quẻ Cát Tường",
      badge: "MIỄN PHÍ SHIP",
      probability: 48,
      headline: "FREESHIP TOÀN QUỐC",
      description: "Miễn phí vận chuyển cho đơn từ 550.000đ (+ ưu đãi giá Sỉ/CTV khi lấy từ 5 set)",
      condition: "Hiệu lực 72 giờ · Không cộng dồn phí ship",
      minOrder: 550000,
      recommendedTier: "pho-thong",
      accentColor: "#F2D17A"
    }
  ]
};
