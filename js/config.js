// Cấu hình thương hiệu & cơ cấu giải thưởng — Hoàng My Tết Đinh Mùi 2027
window.HOANGMY_CONFIG = {
  brandName: "Hoàng My",
  campaignTitle: "Gieo Quẻ Đinh Mùi 2027",
  campaignSubtitle: "Rước lộc đầu năm · Chọn giỏ quà hợp vía",
  year: 2027,
  zaloPhone: "0988845493",
  zaloDisplayName: "em My",
  zaloUrl: "https://zalo.me/0988845493",
  facebookUrl: "https://www.facebook.com/hoangmy9292",
  facebookDisplayName: "Facebook Hoàng My",
  tetDateIso: "2027-02-06T00:00:00+07:00",
  wholesaleNote: "Chiết khấu sỉ hấp dẫn từ 5 set — liên hệ trực tiếp SĐT/Zalo em My (0988845493) để nhận bảng giá sỉ tốt nhất.",
  hashtag: "#GioQuaTetHoangMy",
  voucherValidityHours: 72,
  storageKeyLeads: "hoangmy_tet2027_leads",
  storageKeyState: "hoangmy_tet2027_state",
  storageKeyCart: "hoangmy_tet2027_cart",
  // Google Sheet lưu Lead & Đơn hàng: https://docs.google.com/spreadsheets/d/1YirZYS2tArQYr8HRDQT_rMBideRSwCH1FKvarhaWckk/edit
  // Dán URL Web App từ Google Apps Script (file google-apps-script.gs) vào đây để tự động ghi dòng mới:
  webhookUrl: "https://script.google.com/macros/s/AKfycbwO_AfPRh-90W9ERy8qglp_3-IbuHRCP7JqjWWd9xrrl77AF91RT5wKLQ2nKPWda3drDg/exec",
  defaultTurns: 2,
  maxAutoTurns: 3,
  regenIntervalHours: 4, // Tự cộng +1 lượt mỗi 4 giờ (tối đa 3 lượt tích lũy tự động)
  missions: [
    {
      id: "daily-checkin",
      icon: "☀️",
      title: "Điểm danh đầu ngày",
      desc: "Mỗi ngày mới vào gieo quẻ nhận ngay +1 lượt miễn phí.",
      reward: 1,
      type: "daily"
    },
    {
      id: "view-product",
      icon: "👀",
      title: "Xem chi tiết 1 mẫu giỏ quà",
      desc: "Bấm vào bất kỳ mẫu giỏ quà Tết 2027 nào để xem ảnh lớn & thành phần.",
      reward: 1,
      type: "auto"
    },
    {
      id: "add-cart",
      icon: "🛒",
      title: "Thêm 1 giỏ quà vào giỏ hàng",
      desc: "Chọn mẫu yêu thích để tính tổng tiền & tự trừ ưu đãi.",
      reward: 1,
      type: "auto"
    },
    {
      id: "share-game",
      icon: "📤",
      title: "Chia sẻ game cho bạn bè",
      desc: "Copy link & lời mời đăng lên Facebook / Threads / Zalo.",
      reward: 1,
      type: "action"
    },
    {
      id: "visit-zalo",
      icon: "💬",
      title: "Ghé thăm Zalo Hoàng My",
      desc: "Kết nối Zalo 0988845493 để được tư vấn mẫu đẹp & giá sỉ.",
      reward: 1,
      type: "action"
    }
  ],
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
  // 5 phần quà chính thức khi lắc ống xăm (Tổng tỷ lệ = 100%)
  prizeTiers: [
    {
      id: "giam-50k",
      prefix: "50K",
      rankName: "Quẻ Đại Cát",
      badge: "GIẢM 50K",
      type: "discount",
      probability: 10,
      discountAmount: 50000,
      minOrder: 1500000,
      headline: "GIẢM NGAY 50.000Đ",
      description: "Giảm trực tiếp 50.000đ vào tổng đơn hàng từ 1.500.000đ (nhóm Hộp VIP, Vali gỗ, Giỏ cao cấp hoặc mua nhiều set).",
      condition: "Áp dụng cho đơn hàng từ 1.500.000đ · Hiệu lực 72 giờ",
      recommendedTier: "cao-cap",
      accentColor: "#F5C451"
    },
    {
      id: "giam-30k",
      prefix: "30K",
      rankName: "Quẻ Phú Quý",
      badge: "GIẢM 30K",
      type: "discount",
      probability: 20,
      discountAmount: 30000,
      minOrder: 1000000,
      headline: "GIẢM NGAY 30.000Đ",
      description: "Giảm trực tiếp 30.000đ vào tổng đơn hàng từ 1.000.000đ (ghép nhiều set hoặc chọn dòng cao cấp đều được tính).",
      condition: "Áp dụng cho đơn hàng từ 1.000.000đ · Hiệu lực 72 giờ",
      recommendedTier: "cao-cap",
      accentColor: "#E5B94E"
    },
    {
      id: "freeship-hn",
      prefix: "FS",
      rankName: "Quẻ Hanh Thông",
      badge: "FREESHIP HÀ NỘI",
      type: "freeship",
      probability: 20,
      discountAmount: 0,
      minOrder: 0,
      headline: "FREESHIP TẠI HÀ NỘI",
      description: "Miễn phí giao hàng tận nơi cho mọi đơn hàng giỏ quà Tết trong khu vực Hà Nội.",
      condition: "Áp dụng tại Hà Nội · Hiệu lực 72 giờ",
      recommendedTier: "chu-luc",
      accentColor: "#F2D17A"
    },
    {
      id: "giam-10k",
      prefix: "10K",
      rankName: "Quẻ An Khang",
      badge: "GIẢM 10K",
      type: "discount",
      probability: 30,
      discountAmount: 10000,
      minOrder: 0,
      headline: "GIẢM NGAY 10.000Đ",
      description: "Giảm trực tiếp 10.000đ cho tất cả các đơn hàng giỏ quà Tết Hoàng My (không yêu cầu giá trị tối thiểu).",
      condition: "Áp dụng cho mọi đơn hàng · Hiệu lực 72 giờ",
      recommendedTier: "pho-thong",
      accentColor: "#E5B94E"
    },
    {
      id: "thiep-chuc-tet",
      prefix: "TM",
      rankName: "Quẻ Cát Tường",
      badge: "QUÀ TẶNG TẾT",
      type: "gift",
      probability: 20,
      discountAmount: 0,
      minOrder: 0,
      headline: "THIỆP MỪNG NĂM MỚI",
      description: "Tặng kèm 01 Thiệp Mừng Năm Mới Đinh Mùi 2027 thiết kế đẹp, in sẵn câu chúc hay gửi kèm giỏ quà.",
      condition: "Tặng kèm mọi đơn hàng · Có thể đổi lời chúc trong ô Ghi chú",
      recommendedTier: "chu-luc",
      accentColor: "#F7DC88"
    }
  ],
  // Bộ câu chúc hay đi kèm phần quà "Thiệp mừng năm mới"
  greetingMessages: [
    "Chúc năm mới Đinh Mùi 2027: Vạn sự hanh thông, tài lộc đầy nhà, gia đạo bình an, tiếng cười rộn rã quanh năm!",
    "Xuân sang phúc lộc gõ cửa: Chúc bạn và gia đình một năm dồi dào sức khỏe, công thành danh toại, trăm điều như ý!",
    "Cung chúc Tân Xuân 2027: Tiền vào như nước, hạnh phúc đong đầy, đi đâu cũng gặp quý nhân, làm gì cũng thuận buồm xuôi gió!",
    "Năm mới Đinh Mùi an khang thịnh vượng: Chúc mọi dự định đều đơm hoa kết trái, mỗi ngày đều rạng rỡ niềm vui!",
    "Kính chúc một năm mới Sức khỏe dẻo dai – Tài lộc ngập tràn – Sum vầy ấm áp bên những người thương yêu!",
    "Đón xuân 2027 bình an: Chúc nhà nhà sung túc, người người vui khỏe, chốt đơn thuận lợi, vạn điều tốt lành!"
  ]
};
