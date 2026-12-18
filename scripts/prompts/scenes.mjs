/**
 * DANH MỤC CẢNH cho Gemini — hợp đồng dữ liệu với src/News/scenes.tsx.
 * Đổi field ở scenes.tsx thì đổi ví dụ ở đây. Cảnh "outro" do code tự thêm (scripts/freeform.mjs).
 */
import { renderMinimums } from "../../src/library/catalog.mjs";

/**
 * Danh sách tin cho prompt; "CÓ ẢNH" = có ảnh bìa; 🔥 = đang viral (điểm HN / sao GitHub).
 * `_n` = số thứ tự trong danh sách gốc — giữ nguyên khi chỉ đưa vài bài, vì "photo": N tra theo số gốc.
 */
export const fmtNews = (newsItems = [], textLen = 700) =>
  newsItems
    .map(
      (n, i) =>
        `[${n._n || i + 1}] ${n.title}\n    Nguồn: ${n.source || n.url || "?"} · ${n.publishedDate || "?"}${
          n.image ? " · CÓ ẢNH" : ""
        }${n.hot ? `\n    🔥 ĐANG VIRAL: ${n.hot}` : ""}\n    ${String(n.text || "").slice(0, textLen)}`
    )
    .join("\n\n");

export const SCENES = `
## PHONG CÁCH HÌNH
Bản tin cho doanh nghiệp, tối giản hiện đại: nền trắng cả video, chữ đen rất to, MỘT màu nhấn
cam #FF5B1F, thẻ xám nhạt #F4F4F5 bo góc. Không gradient. Đỏ #DC2626 = tiêu cực, xanh #16A34A = tích cực.
Chữ trên hình NGẮN (đọc trong 1 giây), giọng điềm tĩnh như bản tin kinh tế — hình to, chữ ít.

Mỗi cảnh có "emoji": MỘT emoji nghiêm túc đúng nội dung (💰 🏭 📈 📉 🤝 ⚖️ 🏦 🤖 🔒 💻 📱 🧠),
không mặt cười / meme.

${renderMinimums()}

## 17 LOẠI CẢNH (dữ liệu từng loại — ghi đúng tên field)

### cover — BẮT BUỘC là cảnh 1. Hook: một câu khiến người xem phải xem tiếp.
{ "type":"cover", "kicker":"AN NINH MẠNG",   // 1-3 từ IN HOA
  "title":"Google khoá chặt AI săn lỗ hổng",  // 5-8 từ, có chủ thể + hành động cụ thể
  "accent":"khoá",                            // ĐÚNG 1 từ có thật trong title
  "meta":"Theo The Verge · 17/12/2026",       // nguồn thật + ngày
  "photo":2 }                                 // optional, xem ẢNH

### headline — một câu chốt chữ to (chuyển ý / nhấn điều quan trọng nhất)
{ "type":"headline", "kicker":"ĐIỀU ĐÁNG NÓI",
  "text":"Mô hình giả vờ ngoan để qua bài kiểm tra",   // 5-9 từ
  "highlightWords":["giả vờ ngoan"] }                  // cụm có thật trong text

### stat — MỘT con số lớn, đếm lên
{ "type":"stat", "value":140, "unit":"lỗ hổng",
  "label":"Lỗ hổng zero-day tìm thấy trong 2 tuần",
  "delta":"Chưa từng được công bố", "deltaTone":"red",   // optional; amber|red|green|sky
  "note":"Nguồn: Google DeepMind" }

### bars — so sánh 2-4 con số CÙNG đơn vị
{ "type":"bars", "title":"Chi phí huấn luyện", "unit":"TRIỆU USD",
  "items":[ { "label":"GPT-4", "value":78 }, { "label":"Gemini Ultra", "value":191, "highlight":true } ] }

### versus — hai con số đối đầu
{ "type":"versus", "title":"Tốc độ rà soát",
  "a":{ "name":"Titanium", "value":15, "unit":"phút" },
  "b":{ "name":"Đội chuyên gia", "value":3, "unit":"ngày" },
  "note":"Cùng một bộ mã nguồn" }

### compare — hai bên / trước-sau, nhiều tiêu chí chữ
{ "type":"compare", "title":"Khác gì bản cũ",
  "left":{ "name":"Trước", "tag":"THỦ CÔNG", "tone":"red", "points":["Kiểm tra từng file","Mất vài ngày"] },
  "right":{ "name":"Nay", "tag":"TỰ ĐỘNG", "tone":"green", "points":["Quét toàn bộ repo","Báo cáo trong 15 phút"] } }

### steps — diễn biến / quy trình / cách dùng, 2-4 bước
{ "type":"steps", "title":"Cài trong 3 bước",
  "items":[ { "label":"Cài gói", "note":"npm install x" }, { "label":"Cấu hình", "note":"Thêm API key" } ] }

### quote — trích dẫn NGUYÊN VĂN có trong tin (dịch sát nếu tiếng Anh)
{ "type":"quote", "text":"Đây là mô hình bảo mật mạnh nhất chúng tôi từng xây.",
  "author":"Demis Hassabis", "source":"Google DeepMind", "photo":3 }

### donut — MỘT tỷ lệ % (0-100)
{ "type":"donut", "title":"Thị phần chip AI", "value":82, "centerSub":"Nvidia",
  "label":"Nvidia nắm phần lớn chip huấn luyện AI", "note":"Nguồn: TechInsights" }

### line — xu hướng theo thời gian, 3-8 điểm
{ "type":"line", "title":"Doanh thu theo quý", "unit":"TỶ USD", "suffix":" tỷ",
  "points":[ {"label":"Q1","value":12}, {"label":"Q2","value":18}, {"label":"Q3","value":27} ],
  "note":"Gấp đôi sau hai quý" }

### ticker — giá cổ phiếu / chỉ số, % thay đổi
{ "type":"ticker", "kicker":"PHIÊN HÔM NAY", "symbol":"NVDA", "name":"Nvidia",
  "price":131.5, "currency":"USD", "change":-6.2, "period":"1 ngày",
  "series":[140,139,141,137,135,132,131.5], "note":"Mất gần 200 tỷ USD vốn hoá" }

### kpis — 2-4 ô chỉ số nhanh
{ "type":"kpis", "title":"Repo trong 4 con số",
  "items":[ { "emoji":"⭐", "value":"27.673", "label":"Sao GitHub", "highlight":true },
            { "emoji":"📅", "value":"7", "unit":" ngày", "label":"Tuổi repo" } ] }

### checklist — 2-4 ý: điều cần biết / nên làm / có-không (✓ / ✕)
{ "type":"checklist", "kicker":"DOANH NGHIỆP NÊN LÀM", "title":"Trước khi dùng thử",
  "items":[ "Kiểm tra giấy phép mã nguồn", { "text":"Đưa dữ liệu khách hàng lên ngay", "ok":false } ] }

### newscard — trích một bài báo (nguồn, tiêu đề, đoạn trích)
{ "type":"newscard", "source":"Reuters", "date":"12/12/2026", "tag":"ĐỘC QUYỀN",
  "headline":"Apple đàm phán mua startup AI 6 tỷ USD", "highlightWords":["6 tỷ USD"],
  "excerpt":"Thương vụ sẽ là lớn nhất lịch sử Apple.", "photo":1 }

### photo — ẢNH THẬT chiếm nửa khung + chú thích (chỉ khi có ẢNH)
{ "type":"photo", "photo":2, "kicker":"TẠI SỰ KIỆN",
  "caption":"Titanium chỉ mở cho đối tác", "highlightWords":["đối tác"] }   // 4-8 từ

### grid — lưới N ô, M ô sáng: cho TỶ LỆ / "chỉ một phần nhỏ"
{ "type":"grid", "eyebrow":"Mỗi token đi qua", "headline":"Chỉ một phần nhỏ bật sáng",
  "cols":27, "total":501, "active":23, "totalUnit":"tỷ",
  "percentLabel":"tham số hoạt động mỗi token", "caption":"501 tỷ tham số, mỗi lần chỉ dùng 23 tỷ." }

### canvas — TỰ VẼ sơ đồ trên khung 900 × 1200 (gốc trên-trái). Chỉ dùng khi có ý tưởng hình
rõ ràng (luồng dữ liệu, kiến trúc, sơ đồ quan hệ) mà các loại trên không làm được.
{ "type":"canvas", "elements":[
  { "kind":"text", "x":0, "y":0, "w":900, "size":52, "weight":900, "text":"Dữ liệu đi đâu?", "delay":2 },
  { "kind":"rect", "x":0, "y":220, "w":380, "h":160, "radius":16, "fill":"#F4F4F5", "delay":6 },
  { "kind":"text", "x":30, "y":270, "w":330, "size":40, "text":"Điện thoại", "delay":8 },
  { "kind":"line", "x1":380, "y1":300, "x2":520, "y2":300, "color":"#09090B", "width":8, "animate":"draw", "delay":12 },
  { "kind":"circle", "x":450, "y":760, "r":150, "fill":"#FF5B1F", "animate":"grow", "delay":20 },
  { "kind":"path", "d":"M450,380 C450,500 450,560 450,610", "stroke":"#09090B", "strokeWidth":8, "animate":"draw", "delay":16 } ] }
Luật canvas: kind chỉ là text|rect|circle|line|polygon|path; 8-30 phần tử; trải từ y≈0 tới y≈1000;
chữ size ≥ 36, nét ≥ 4; mỗi khối có chữ giải thích; có đường nối và ít nhất một hình không phải
chữ nhật; "delay" (frame, 30 = 1 giây) lệch nhau 4-8; "animate": "draw" cho line/path/polygon,
"grow" cho circle. Chỉ dùng màu trong bảng màu.
`.trim();
