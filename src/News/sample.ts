import type { NewsScene, NewsScript } from "./NewsVideo";

/** Lời đọc giả cho mẫu (bản thật lấy mốc từng từ từ TTS) — để xem phụ đề chạy ở mọi cảnh. */
const NARRATION = [
  "",
  "OpenAI xác nhận doanh thu niên hóa chỉ năm mươi tỷ đô.",
  "Báo cáo hồi tháng chín nói sáu mươi tám tỷ, nhưng con số thật thấp hơn.",
  "Nhưng khoan, so với Anthropic thì sao?",
  "Khác biệt nằm ở cách tính: gộp hay thuần.",
  "Mọi chuyện bắt đầu từ một buổi gặp nhà đầu tư.",
  "Với mô hình năm trăm tỷ tham số, mỗi lần chỉ bật hai mươi ba tỷ.",
  "Một phần ba số tiền chảy sang nhà cung cấp đám mây.",
  "Bloomberg kết luận: các con số không so sánh được.",
  "Reuters đưa tin độc quyền về thương vụ mới.",
  "Cổ phiếu Nvidia mất hơn sáu phần trăm trong một phiên.",
  "Doanh thu tăng gấp đôi chỉ sau hai quý.",
  "Nvidia vẫn nắm tám mươi hai phần trăm thị trường chip huấn luyện.",
  "Thương vụ gói gọn trong bốn con số.",
  "Doanh nghiệp cần nhớ ba điều sau.",
  "Theo dõi Nexo Studio để không bỏ lỡ tin công nghệ.",
];
const say = (text: string, seconds = 4) => {
  const ws = text.split(" ").filter(Boolean);
  const step = (seconds - 0.6) / Math.max(1, ws.length);
  return ws.map((w, i) => ({ w, s: 0.3 + i * step, e: 0.3 + (i + 0.9) * step }));
};
const withWords = (scenes: NewsScene[]) =>
  scenes.map((s, i) => (s.words || !NARRATION[i] ? s : { ...s, words: say(NARRATION[i], s.seconds) }));

/** Kịch bản mẫu đủ mọi loại cảnh — để xem trước trong Studio và render kiểm tra. */
export const SAMPLE: NewsScript = {
  brand: "NEXO STUDIO",
  metadata: { category: "AI" },
  scenes: withWords([
    {
      type: "cover",
      seconds: 4,
      kicker: "TÀI CHÍNH AI",
      title: "70 tỷ USD không có thật",
      accent: "không",
      meta: "Theo CNBC · Bloomberg · 10/2026",
      words: "Con số bảy mươi tỷ đô hóa ra không có thật".split(" ").map((w, i) => ({ w, s: 0.3 + i * 0.32, e: 0.6 + i * 0.32 })),
    },
    {
      type: "stat",
      seconds: 5,
      value: 50,
      unit: "tỷ USD",
      label: "Doanh thu niên hóa OpenAI, cuối tháng 9/2026",
      delta: "Thấp hơn 18 tỷ so với con số đã báo",
      deltaTone: "red",
      note: "Nguồn: Financial Times",
    },
    {
      type: "bars",
      seconds: 6,
      title: "Con số đã đổi thế nào",
      unit: "tỷ USD / năm",
      items: [
        { label: "Báo cáo hồi tháng 9", value: 68 },
        { label: "OpenAI xác nhận", value: 50, highlight: true, note: "Doanh thu thuần" },
        { label: "Mục tiêu cuối 2026", value: 70 },
      ],
    },
    {
      type: "versus",
      seconds: 5,
      title: "Nhưng khoan —",
      a: { name: "OpenAI", value: 50, unit: "tỷ USD · 9/2026" },
      b: { name: "Anthropic", value: 65, unit: "tỷ USD · 7/2026" },
      note: "Hai con số này không so sánh được: một bên thuần, một bên gộp.",
    },
    {
      type: "beforeafter",
      seconds: 6,
      labels: { before: "CÁCH CŨ", after: "CÁCH MỚI" },
      before: { title: "Tính gộp", points: ["Cộng cả tiền qua đối tác", "Con số trông lớn hơn"] },
      after: { title: "Tính thuần", points: ["Chỉ tiền công ty tự thu", "Nhỏ hơn nhưng đúng hơn"] },
    },
    {
      type: "steps",
      seconds: 6,
      title: "Chuyện gì đã xảy ra",
      items: [
        { label: "OpenAI nói với nhà đầu tư", note: "Doanh thu niên hóa ~50 tỷ USD", date: "09/2026" },
        { label: "CNBC xác nhận", note: "Con số 68 tỷ gồm cả doanh thu đối tác" },
        { label: "Cổ phiếu AI lao dốc", note: "Nhóm chip dẫn đầu đà giảm" },
      ],
    },
    {
      type: "grid",
      seconds: 7,
      eyebrow: "Mỗi token đi qua",
      headline: "Chỉ một phần nhỏ bật sáng",
      cols: 27,
      total: 501,
      active: 23,
      totalUnit: "tỷ",
      percentLabel: "tham số hoạt động",
      caption: "501 tỷ tham số tổng, mỗi lần chỉ đánh thức 23 tỷ.",
    },
    {
      type: "canvas",
      seconds: 6,
      elements: [
        { kind: "text", x: 0, y: 0, w: 900, size: 56, weight: 900, text: "Tiền chảy qua đâu?" },
        { kind: "rect", x: 0, y: 200, w: 380, h: 160, radius: 8, fill: "#F4F4F5", delay: 6 },
        { kind: "text", x: 30, y: 250, w: 340, size: 40, color: "#09090B", text: "Khách hàng", delay: 8 },
        { kind: "line", x1: 380, y1: 280, x2: 520, y2: 280, color: "#09090B", width: 10, animate: "draw", delay: 14 },
        { kind: "rect", x: 520, y: 200, w: 380, h: 160, radius: 8, fill: "#FF5B1F", delay: 18 },
        { kind: "text", x: 550, y: 250, w: 340, size: 40, color: "#09090B", text: "AWS / Azure", delay: 20 },
        { kind: "circle", x: 450, y: 700, r: 160, fill: "#F4F4F5", stroke: "#09090B", strokeWidth: 8, animate: "grow", delay: 26 },
        { kind: "text", x: 300, y: 660, w: 300, size: 72, align: "center", color: "#09090B", text: "30%", delay: 32 },
      ],
    },
    {
      type: "quote",
      seconds: 4,
      text: "Các con số không so sánh được với nhau.",
      author: "Bloomberg",
      source: "10/10/2026",
    },
    {
      type: "newscard",
      seconds: 5,
      source: "Reuters",
      date: "12/12/2026",
      tag: "ĐỘC QUYỀN",
      headline: "Apple đàm phán mua startup AI giá 6 tỷ USD",
      highlightWords: ["6 tỷ USD"],
      excerpt: "Thương vụ có thể là lớn nhất trong lịch sử Apple.",
    },
    {
      type: "ticker",
      seconds: 5,
      kicker: "PHIÊN HÔM NAY",
      symbol: "NVDA",
      name: "Nvidia",
      price: 131.5,
      currency: "USD",
      change: -6.2,
      period: "1 ngày",
      series: [140, 139, 141, 137, 135, 132, 131.5],
      note: "Mất gần 200 tỷ USD vốn hoá",
    },
    {
      type: "line",
      seconds: 6,
      title: "Doanh thu tăng thế nào",
      unit: "TỶ USD",
      suffix: " tỷ",
      points: [
        { label: "Q1", value: 12 },
        { label: "Q2", value: 18 },
        { label: "Q3", value: 27 },
        { label: "Q4", value: 31 },
      ],
      note: "Gấp đôi chỉ sau hai quý",
    },
    { type: "donut", seconds: 5, title: "Thị phần chip AI", value: 82, centerSub: "Nvidia", label: "Nvidia nắm phần lớn chip huấn luyện AI" },
    {
      type: "kpis",
      seconds: 6,
      title: "Thương vụ trong 4 con số",
      items: [
        { emoji: "💰", value: "6,5", unit: " tỷ $", label: "Giá mua", highlight: true },
        { emoji: "👥", value: "1.200", label: "Nhân sự" },
        { emoji: "🌏", value: "40", unit: "+", label: "Quốc gia" },
        { emoji: "📅", value: "2027", label: "Hoàn tất" },
      ],
    },
    {
      type: "checklist",
      seconds: 6,
      kicker: "DOANH NGHIỆP CẦN BIẾT",
      title: "Luật dữ liệu mới từ 1/7",
      items: ["Phải lưu dữ liệu trong nước", "Báo cáo sự cố trong 72 giờ", { text: "Chuyển dữ liệu ra nước ngoài tự do", ok: false }],
    },
    { type: "outro", seconds: 5, cta: "Theo dõi Nexo Studio", sub: "Tin công nghệ mới mỗi Thứ 2 · 4 · 6", contact: "nexostudio.vn" },
  ]),
};
