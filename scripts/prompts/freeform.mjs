/**
 * PROMPT TỰ DO — AI tự biên kịch + tự dựng graphic từ tin tức.
 *
 * Khác với prompt cũ: AI KHÔNG chọn "visualType" từ menu 6 khung cứng, mà tự
 * quyết định kể chuyện bằng cách nào và xuất ra DỮ LIỆU cho từng primitive.
 * Mỗi primitive trong src/VideoTemplate/FreeScenes.tsx render được mọi nội dung
 * khớp schema — nên graphic thật sự thay đổi theo tin.
 */
import { renderMinimums } from "../../src/library/catalog.mjs";


/**
 * HƯỚNG DỰNG HÌNH — luân phiên mỗi video một hướng.
 *
 * Vì sao cần: prompt liệt kê primitive theo thứ tự, AI có xu hướng đi dọc danh sách
 * và ra đúng một chuỗi "cover > stat > bars > compare > versus > steps > quote > outro"
 * cho MỌI tin. Đó là lý do các video trông giống nhau chỉ đổi chữ.
 *
 * Mỗi hướng ép một "bộ xương" primitive khác nhau -> ngữ pháp hình ảnh khác nhau.
 */
export const VISUAL_DIRECTIONS = [
  {
    key: "QUY_MO",
    name: "QUY MÔ",
    brief:
      "Kể tin bằng ĐỘ LỚN. Người xem phải cảm được con số to đến mức nào, " +
      "không chỉ đọc nó. Ưu tiên đếm, lặp, trải dài, đóng dấu.",
    spine: ["grid", "stat", "bars", "donut", "kpis", "canvas"],
    need: 3,
    limit: ["versus"],
  },
  {
    key: "DOI_CHIEU",
    name: "ĐỐI CHIẾU",
    brief:
      "Đặt hai thứ cạnh nhau và để người xem tự thấy khác biệt. " +
      "Cấu trúc video là các cặp so sánh nối tiếp, không phải liệt kê.",
    spine: ["versus", "compare", "bars", "steps", "checklist"],
    need: 3,
    limit: ["grid"],
  },
  {
    key: "TU_VE",
    name: "TỰ VẼ",
    brief:
      "Bố cục hình riêng cho đúng tin này bằng canvas: tự đặt từng khối, đường, " +
      "mũi tên, vòng tròn theo toạ độ. Càng ít khung có sẵn càng tốt.",
    spine: ["canvas"],
    need: 2,
    limit: ["stat", "bars"],
  },
  {
    key: "DIEN_BIEN",
    name: "DIỄN BIẾN",
    brief:
      "Kể như một chuỗi sự kiện: cái gì xảy ra, rồi cái gì, và hệ quả là gì. " +
      "Mỗi cảnh là một mắt xích, không phải một con số rời.",
    spine: ["steps", "newscard", "line", "headline", "canvas", "quote"],
    need: 3,
    limit: ["bars"],
  },
  {
    key: "THI_TRUONG",
    name: "THỊ TRƯỜNG",
    brief:
      "Kể như bản tin tài chính: giá, % biến động, xu hướng và tác động lên doanh nghiệp. " +
      "Dùng khi tin có cổ phiếu, định giá, doanh thu theo quý, thị phần.",
    spine: ["ticker", "line", "donut", "kpis", "newscard"],
    need: 3,
    limit: ["grid"],
  },
  {
    key: "TRON",
    name: "TRỘN",
    brief:
      "Trộn số liệu với hình vẽ tay: một cảnh cho quy mô, một cảnh tự bố cục, " +
      "một cảnh đối chiếu. Không cảnh nào được là 'khung mặc định'.",
    spine: ["grid", "headline", "canvas", "compare", "ticker", "newscard"],
    need: 3,
    limit: ["bars"],
  },
];

export const directionBlock = (dir, recentTypes = []) => {
  const avoid = dir.limit.length
    ? `\n- HẠN CHẾ TỐI ĐA (chỉ dùng khi bất khả kháng): ${dir.limit.join(", ")}`
    : "";

  const recent = recentTypes.length
    ? `\n\n## CHUỖI CẢNH CỦA VIDEO TRƯỚC — KHÔNG ĐƯỢC GIỐNG\n${recentTypes
        .map((t, i) => `- Video trước ${i + 1}: ${t}`)
        .join("\n")}\n\nVideo đợt này phải có chuỗi primitive KHÁC. Tối thiểu: **3 cảnh đầu** không
được trùng 3 cảnh đầu của bất kỳ video nào ở trên.`
    : "";

  return `## HƯỚNG DỰNG HÌNH ĐỢT NÀY — BẮT BUỘC

Đợt này bạn dựng theo hướng: **${dir.name}**

${dir.brief}

- Phải có ÍT NHẤT ${dir.need} cảnh thuộc nhóm này: ${dir.spine
    .map((s) => `"${s}"`)
    .join(", ")}
- Trong nhóm đó phải dùng ÍT NHẤT 2 loại KHÁC NHAU. Không lặp một loại quá 2 lần
  trong cùng video — 3 cảnh "grid" liền nhau là lỗi.${avoid}${recent}`;
};

/** Danh sách tin cho prompt; "CÓ ẢNH" = bài có ảnh bìa, cảnh dùng được "photo": N; 🔥 = đang viral. */
export const fmtNews = (newsItems = []) =>
  newsItems
    .map(
      (n, i) =>
        `[${i + 1}] ${n.title}\n    Nguồn: ${n.source || n.url || "?"} · ${n.publishedDate || "?"}${
          n.image ? " · CÓ ẢNH" : ""
        }${n.hot ? `\n    🔥 ĐANG VIRAL: ${n.hot}` : ""}\n    ${String(n.text || "").slice(0, 700)}`
    )
    .join("\n\n");

/** Luật chọn chủ đề — dùng chung cho brainstorm, viết kịch bản và đường ép hướng. */
export const PICK_STORY = `Chọn tin HOT nhất, đáng chia sẻ nhất cho người làm doanh nghiệp / công nghệ:
   - Ưu tiên bài có dòng "🔥 ĐANG VIRAL" (điểm Hacker News / sao GitHub cao) hoặc sự kiện
     mà NHIỀU nguồn cùng đưa tin. Tin quốc tế cũng được — viết lại hoàn toàn bằng tiếng Việt,
     giữ nguyên tên riêng, ghi tên báo gốc.
   - Nếu chọn repo GitHub: làm video CHIA SẺ KIẾN THỨC — repo giải quyết vấn đề gì, dùng thế nào,
     ai nên dùng, vì sao đang được nhiều sao. Không bịa tính năng ngoài nội dung đã cho.
   - Bỏ qua bài không phải công nghệ (lịch sử, đời sống...) dù điểm cao.`;

export const FREE_PRIMITIVES = `
## BỘ CẢNH (18 loại — "canvas" để tự vẽ, còn lại dựng sẵn)

Phong cách hình: bản tin cho doanh nghiệp, tối giản hiện đại — nền trắng cho cả video,
chữ đen rất to, MỘT màu nhấn cam, thẻ xám nhạt bo góc, không viền. Không gradient.
Bảng màu (chỉ dùng các màu này): đen #09090B, trắng #FFFFFF, xám nhạt #F4F4F5,
xám #71717A, cam nhấn #FF5B1F, đỏ #DC2626 (tiêu cực), xanh lá #16A34A (tích cực).
Cam chỉ dùng cho ĐIỂM NHẤN quan trọng nhất, không tô cam tràn lan.
Chữ trên hình phải NGẮN, giọng điềm tĩnh, chính xác như bản tin kinh tế — hình to, chữ ít.

Mỗi cảnh NÊN có "emoji": MỘT emoji minh hoạ đúng nội dung cảnh, hệ thống đặt nó trong
huy hiệu tròn (vd 💰 doanh thu, 🏭 sản xuất, 📈 tăng trưởng, 📉 sụt giảm, 🤝 hợp tác,
⚖️ pháp lý, 🏦 ngân hàng, 🤖 AI, 🔒 bảo mật). Chọn emoji nghiêm túc, tránh mặt cười/meme.
Bỏ trống thì hệ thống tự chọn theo loại cảnh.

ẢNH THẬT: bài nào trong danh sách tin ghi "CÓ ẢNH" thì cảnh "cover", "headline", "newscard",
"quote", "photo" được thêm "photo": N (N = số thứ tự [N] của bài đó) để hiện ảnh bìa bài báo,
kèm nhãn nguồn.
- Chỉ dùng ảnh của bài ĐANG KỂ (đúng sự kiện, đúng công ty). Không lấy ảnh bài khác cho đẹp.
- 2–3 cảnh có ảnh mỗi video khi có bài "CÓ ẢNH"; nên có ở cover + một cảnh "photo" giữa video.
  Mỗi bài chỉ có 1 ảnh và mỗi ảnh chỉ hiện MỘT lần: cảnh thứ hai dùng lại cùng N sẽ bị bỏ ảnh.
  Muốn 2–3 ảnh thì dùng N của các bài KHÁC NHAU cùng nói về sự kiện này. Không đặt "photo" cho bài không ghi "CÓ ẢNH".
- Cảnh có ảnh thì chữ phải ngắn hơn (title cover ≤ 7 từ, text headline ≤ 8 từ).

${renderMinimums()}

### 1. cover — mở đầu, 1 câu gây sốc/tò mò
{ "type":"cover", "seconds":4,
  "kicker":"TÀI CHÍNH AI",              // 1-3 từ, IN HOA
  "title":"70 tỷ USD không có thật",    // 5-9 từ
  "accent":"không",                     // ĐÚNG 1 từ trong title, sẽ có khối vàng nhấn
  "meta":"Theo CNBC · Bloomberg · 10/2026" }

### 1b. headline — một câu chốt chữ to giữa video (chuyển ý, nhấn mạnh)
{ "type":"headline", "seconds":4,
  "kicker":"ĐIỀU ĐÁNG NÓI",             // optional
  "text":"Mô hình giả vờ ngoan để qua bài kiểm tra",   // 5-10 từ
  "highlightWords":["giả vờ ngoan"] }   // cụm có thật trong text

### 2. stat — MỘT con số duy nhất, đếm lên
{ "type":"stat", "seconds":5,
  "value":50, "unit":"tỷ USD", "decimals":0,
  "label":"Doanh thu niên hóa OpenAI, cuối tháng 9/2026",
  "delta":"Thấp hơn 18 tỷ so với con số đã báo",   // optional
  "deltaTone":"amber",                              // amber|red|green|sky
  "note":"Nguồn: Financial Times" }                 // optional

### 3. bars — so sánh 2-4 con số cùng đơn vị
{ "type":"bars", "seconds":6,
  "title":"Con số đã đổi thế nào",
  "unit":"TỶ USD / NĂM",
  "items":[
    { "label":"Báo cáo hồi tháng 9", "value":68, "suffix":"", "highlight":false },
    { "label":"OpenAI xác nhận",     "value":50, "highlight":true,
      "note":"Doanh thu thuần, không gộp kênh đối tác" },
    { "label":"Mục tiêu cuối 2026",  "value":70, "highlight":false }
  ] }

### 4. compare — hai cách làm / hai bên, đặt cạnh nhau
{ "type":"compare", "seconds":6,
  "title":"Vì sao hai bên lệch nhau",
  "left":{ "name":"OpenAI", "tag":"NET · THUẦN", "tone":"sky",
           "points":["Chỉ tính doanh thu công ty tự thu","Không gộp tiền chảy qua đối tác"] },
  "right":{ "name":"Anthropic", "tag":"GROSS · GỘP", "tone":"violet",
           "points":["Gộp cả doanh thu bán qua AWS, Google Cloud","Con số vì thế trông lớn hơn"] } }

### 5. versus — hai con số đối đầu, nhấn sự lệch
{ "type":"versus", "seconds":5,
  "title":"Nhưng khoan —",
  "a":{ "name":"OpenAI", "value":50, "unit":"tỷ USD · 9/2026" },
  "b":{ "name":"Anthropic", "value":65, "unit":"tỷ USD · 7/2026" },
  "note":"Hai con số này không so sánh được: một bên thuần, một bên gộp." }

### 6. steps — diễn biến theo thời gian (2-4 bước)
{ "type":"steps", "seconds":6,
  "title":"Chuyện gì đã xảy ra",
  "items":[
    { "label":"OpenAI nói với nhà đầu tư", "note":"Doanh thu niên hóa ~50 tỷ USD" },
    { "label":"CNBC xác nhận",             "note":"Con số 68 tỷ trước đó gồm cả doanh thu đối tác" },
    { "label":"Cổ phiếu AI lao dốc",       "note":"Nhóm chip dẫn đầu đà giảm" }
  ] }

### 7. quote — trích dẫn nguyên văn
{ "type":"quote", "seconds":4,
  "text":"Các con số không so sánh được với nhau.",
  "author":"Bloomberg", "source":"10/10/2026" }

### 7b. donut — MỘT tỷ lệ phần trăm (0-100), vòng tròn vẽ dần
{ "type":"donut", "seconds":5,
  "title":"Thị phần chip AI",
  "value":82, "centerSub":"Nvidia",
  "label":"Nvidia nắm phần lớn chip huấn luyện AI",
  "note":"Nguồn: TechInsights" }            // optional

### 7c. line — XU HƯỚNG theo thời gian, 3-8 điểm (đường vẽ dần, điểm cuối nhấn cam)
{ "type":"line", "seconds":6,
  "title":"Doanh thu tăng thế nào", "unit":"TỶ USD", "suffix":" tỷ",
  "points":[ {"label":"Q1","value":12}, {"label":"Q2","value":18}, {"label":"Q3","value":27} ],
  "note":"Gấp đôi sau hai quý" }

### 7d. ticker — giá cổ phiếu / tiền / chỉ số, có % thay đổi
{ "type":"ticker", "seconds":5,
  "kicker":"PHIÊN HÔM NAY",
  "symbol":"NVDA", "name":"Nvidia", "price":131.5, "currency":"USD",
  "change":-6.2, "period":"1 ngày",                 // âm = đỏ ▼, dương = xanh ▲
  "series":[140,139,141,137,135,132,131.5],         // optional, sparkline
  "note":"Mất gần 200 tỷ USD vốn hoá" }

### 7e. kpis — 2-4 ô chỉ số nhanh, mỗi ô 1 emoji
{ "type":"kpis", "seconds":6,
  "title":"Thương vụ trong 4 con số",
  "items":[
    { "emoji":"💰", "value":"6,5", "unit":" tỷ $", "label":"Giá mua", "highlight":true },
    { "emoji":"👥", "value":"1.200", "label":"Nhân sự" },
    { "emoji":"🌏", "value":"40", "unit":"+", "label":"Quốc gia" },
    { "emoji":"📅", "value":"2027", "label":"Hoàn tất" } ] }

### 7f. checklist — 2-5 ý ngắn: điều cần biết / đã có - chưa có
{ "type":"checklist", "seconds":6,
  "kicker":"DOANH NGHIỆP CẦN BIẾT",
  "title":"Luật mới áp dụng từ 1/7",
  "items":[ "Phải lưu dữ liệu trong nước", { "text":"Được chuyển dữ liệu tự do", "ok":false } ] }

### 7g. newscard — trích một bài báo: nguồn, tiêu đề, đoạn trích
{ "type":"newscard", "seconds":5,
  "source":"Reuters", "date":"12/12/2026", "tag":"ĐỘC QUYỀN",
  "headline":"Apple đàm phán mua startup AI 6 tỷ USD",
  "highlightWords":["6 tỷ USD"],
  "excerpt":"Thương vụ sẽ là lớn nhất lịch sử Apple." }

### 7h. photo — ẢNH THẬT chiếm nửa khung + chú thích. CHỈ khi có bài "CÓ ẢNH".
{ "type":"photo", "seconds":4, "photo":2,
  "kicker":"TẠI SỰ KIỆN",                 // optional, 1-3 từ
  "caption":"Gemini Titanium chỉ mở cho đối tác",   // 4-8 từ, nói điều ảnh cho thấy
  "highlightWords":["đối tác"] }

### 8. outro — bắt buộc là cảnh CUỐI
{ "type":"outro", "seconds":5,
  "cta":"Theo dõi Nexo Studio",
  "sub":"Tin công nghệ mới mỗi Thứ 2 · 4 · 6" }
Kênh ra video Thứ Hai, Thứ Tư, Thứ Sáu. TUYỆT ĐỐI không hứa "mỗi ngày", "hằng ngày",
"hàng ngày" trong sub hay voiceover. Voiceover outro mẫu: "Theo dõi Nexo Studio để nhận
tin công nghệ mới vào tối thứ Hai, thứ Tư và thứ Sáu."

### 9. canvas — TỰ VẼ. Dùng khi các loại trên không diễn đạt được ý bạn muốn.
Không có giới hạn hình thức. Bạn tự đặt hình khối lên khung vẽ 900 × 1200 px
(gốc toạ độ ở góc trên trái). Dùng cho: bản đồ, sơ đồ mạng, timeline ngang,
biểu đồ đặc biệt, so sánh tự do, bất cứ bố cục nào bạn nghĩ ra.

{ "type":"canvas", "seconds":6,
  "elements":[

    // Chữ — dùng x,y là góc trên trái, w là bề rộng khung chữ
    { "kind":"text", "x":0, "y":0, "w":900, "size":44, "weight":900,
      "text":"Trung tâm dữ liệu AI", "align":"left",
      "color":"#09090B", "opacity":1, "lineHeight":1.3, "delay":2 },

    // Chữ nhật — tự có viền đen dày (sticker). Khối dùng "#FFFFFF", "#FF5B1F", "#F4F4F5"...
    { "kind":"rect", "x":0, "y":700, "w":640, "h":24, "radius":6,
      "fill":"#FF5B1F", "opacity":1, "delay":10 },

    // Tròn — x,y là TÂM
    { "kind":"circle", "x":450, "y":400, "r":90,
      "fill":"#F4F4F5", "stroke":"#09090B", "strokeWidth":6, "animate":"grow", "delay":12 },

    // Đường thẳng
    { "kind":"line", "x1":100, "y1":300, "x2":800, "y2":300,
      "color":"#09090B", "width":8, "animate":"draw", "delay":14 },

    // Đa giác — dùng cho bản đồ, khối hình bất kỳ
    { "kind":"polygon", "points":[[420,120],[520,140],[560,200]],
      "fill":"#FFFFFF", "stroke":"#09090B", "strokeWidth":5,
      "animate":"draw", "delay":16 },

    // Đường cong SVG — cho hình phức tạp
    { "kind":"path", "d":"M100,500 C300,400 600,700 800,550",
      "fill":"none", "stroke":"#09090B", "strokeWidth":8, "animate":"draw", "delay":18 }
  ] }

Quy tắc cho canvas:
- "kind" chỉ được là: text | rect | circle | line | polygon | path.
- Chỉ dùng màu phẳng trong bảng màu ở trên. Không dùng rgba mờ, không gradient.
- Nền cảnh luôn trắng: chữ đen, khối xám nhạt #F4F4F5, điểm nhấn cam #FF5B1F.
- Chữ trong canvas tối thiểu size 36, nét dày tối thiểu 4 — video xem trên điện thoại.
- Toạ độ phải nằm trong 900 × 1200. Đừng đặt chữ ở x < 0 hoặc y > 1100.
- "animate": "draw" cho đường/đa giác (vẽ dần), "grow" cho tròn (nở ra), bỏ trống thì trượt vào.
- "delay" là số frame bắt đầu (30 frame = 1 giây). Đặt lệch nhau 4-8 frame để có nhịp.
- Tối thiểu 8, tối đa 30 phần tử. Canvas chỉ có tiêu đề + 2 ô chữ là cảnh TRỐNG — hỏng.
- Dàn hình trải từ y≈0 tới y≈1000: tiêu đề trên cùng, hình chính ở giữa, kết luận/con số ở dưới.
- Mỗi khối có chữ giải thích bên trong hoặc cạnh nó; nối các khối bằng line/path (mũi tên, luồng)
  và có ít nhất một hình không phải chữ nhật (circle, polygon, path) để cảnh ra HÌNH chứ không ra slide.
- Bản đồ địa lý thật thì toạ độ do bạn ước lượng sẽ méo — chỉ nên dùng cho sơ đồ khái niệm,
  không dùng khi cần đúng vị trí thật.

### 10. grid — lưới N ô, M ô bật sáng. Cho MẬT ĐỘ và TỶ LỆ.
Dùng khi cần cho thấy "chỉ một phần nhỏ" hoặc phân bố trong tổng thể.

{ "type":"grid", "seconds":7,
  "eyebrow":"Mỗi token đi qua",
  "headline":"Chỉ một phần nhỏ bật sáng",
  "cols":27,            // 4-40 cột
  "total":501,          // tổng số ô, tối đa 1200
  "active":23,          // số ô sáng
  "totalUnit":"tỷ",
  "percentLabel":"tham số hoạt động mỗi token",
  "caption":"501 tỷ tham số tổng, nhưng mỗi lần chỉ đánh thức 23 tỷ." }

## LỜI THOẠI (bắt buộc, mọi cảnh đều phải có)

Mỗi cảnh có thêm trường "voiceover": câu tiếng Việt sẽ được đọc thành tiếng.

- 14–22 từ mỗi câu. Đọc tự nhiên, như đang nói với người xem, không như đọc báo.
- Câu này KHÔNG hiện trên hình. Chữ trên hình (headline, title, label) viết ngắn;
  voiceover mới là câu nói đầy đủ.
- Đừng lặp lại y nguyên chữ trên hình. Hình và lời phải bổ sung cho nhau.
- Viết số bằng CHỮ để giọng đọc không sai: "mười nghìn năm trăm GPU", "hai mươi ba tỷ",
  "một triệu token", "Apache hai chấm không".
- Từ viết tắt đọc được thì để nguyên (GPU, AI, NVFP4), từ khó đọc thì viết theo âm.
- Tổng độ dài lời thoại quyết định độ dài video. Video sẽ tự dài ra nếu lời dài hơn
  "seconds" khai báo — nên đừng viết quá dài.
- Giọng đọc tiếng Việt chạy khoảng 4 từ/giây. Mục tiêu 35–45 giây, TỔNG số từ của tất
  cả "voiceover" nằm trong khoảng 140–175 từ.
- NHƯNG nếu tin phức tạp, cần thêm đất để diễn đạt cho rõ, được phép dài tới 55 giây
  (khoảng 215 từ). Thà dài mà đủ ý còn hơn ngắn mà cụt nghĩa.
- Trần tuyệt đối là 55 giây. Đếm lại tổng số từ trước khi trả JSON.

Ví dụ một cảnh có đủ:
{ "type":"grid", "seconds":7, "voiceover":"Mỗi lần chạy, chỉ hai mươi ba tỷ tham số được đánh thức. Chưa tới năm phần trăm bộ não đó thực sự hoạt động.",
  "eyebrow":"Mỗi token đi qua", "headline":"Chỉ một phần nhỏ bật sáng",
  "cols":27, "total":501, "active":23, "totalUnit":"tỷ",
  "percentLabel":"tham số hoạt động mỗi token" }

`.trim();

export const buildFreeformPrompt = (newsItems = [], bannedExtra = [], opts = {}) => {
  const { direction = null, recentTypes = [] } = opts;

  const news = fmtNews(newsItems);

  const banned = bannedExtra.length
    ? `\n\n## CHỦ ĐỀ ĐÃ LÀM (TUYỆT ĐỐI KHÔNG LẶP LẠI)\n${bannedExtra
        .map((t) => `- ${t}`)
        .join("\n")}`
    : "";

  return `Bạn là biên kịch video ngắn kiêm motion designer cho Nexo Studio — kênh tin công nghệ tiếng Việt.

## NGUYÊN TẮC CAO NHẤT
Bạn KHÔNG chọn từ một danh sách khung có sẵn. Bạn tự quyết định câu chuyện, tự chọn cách thể hiện, và tự mô tả graphic bằng DỮ LIỆU. Video phải khiến người xem hiểu tin này trong 40 giây, không cần đọc chữ.

## TIN TỨC ĐẦU VÀO
${news}${banned}

${FREE_PRIMITIVES}

${direction ? directionBlock(direction, recentTypes) : ""}

## LUẬT VIẾT KỊCH BẢN
1. Chọn ĐÚNG MỘT tin làm chủ đề. Không gộp nhiều tin rời rạc.
   ${PICK_STORY}
2. Cấu trúc bắt buộc: cover (hook) → 5-7 cảnh thân → outro. Tổng 7-9 cảnh.
3. Tổng thời lượng 35-45 giây là chuẩn; được phép tới 55 giây nếu cần đủ đất diễn đạt.
4. Phải theo đúng "HƯỚNG DỰNG HÌNH" ở trên. Chuỗi primitive của video này phải KHÁC
   chuỗi của các video trước — không được mở đầu bằng cùng một bộ cảnh quen thuộc.
   Tuyệt đối không dùng 3 cảnh "bars" liên tiếp.
5. Chỉ dùng primitive có trong danh sách trên. Không bịa type mới.
6. "accent" phải là một từ CÓ THẬT trong "title", nguyên văn.
7. Mọi con số phải xuất hiện trong tin đầu vào. Không suy diễn, không làm tròn bừa, không bịa số.
8. Nếu tin không có số liệu thì KHÔNG dùng "stat"/"bars"/"versus"/"donut"/"line"/"ticker"/"kpis"
   — dùng cover/compare/steps/quote/checklist/newscard.
8b. Đa dạng: trong một video không lặp một loại cảnh quá 2 lần; ưu tiên trộn cảnh số liệu
   với cảnh chữ (checklist, newscard, quote) để nhịp không đều đều.
9. "note"/"source" phải ghi nguồn thật lấy từ tin đầu vào.
10. Giọng văn: thẳng, cụ thể, không giật tít rỗng. Tiếng Việt có dấu đầy đủ.
11. MỌI cảnh đều PHẢI có "voiceover" — đó là lời đọc thành tiếng. Chữ hiển thị trên
    hình (title, headline, label) thì viết ngắn, khác với lời đọc.
12. Mỗi video PHẢI có ÍT NHẤT 1 cảnh "canvas" — đó là chỗ duy nhất bạn tự đặt toạ độ,
    tự vẽ hình riêng cho đúng tin này. Đừng bỏ qua: không có canvas là video thành
    khuôn đúc sẵn.

## ĐỊNH DẠNG ĐẦU RA
Chỉ trả về JSON hợp lệ, không markdown, không giải thích:
{
  "metadata": { "topic": "...", "storyKey": "3-5 từ khoá định danh tin này", "category": "AI|TÀI CHÍNH|SẢN PHẨM|CHÍNH SÁCH" },
  "scenes": [ ... ]
}`;
};
