/**
 * PROMPT 2 BƯỚC — biên tập trước, biên kịch sau.
 *
 *   1. buildEditorPrompt  : đọc mọi tin → chọn MỘT tin → bản brief (sự thật nguyên văn, hook, dàn ý).
 *   2. buildScriptPrompt  : chỉ nhìn brief + bài đã chọn → viết cảnh + lời đọc trong ngân sách ký tự.
 * Kịch bản xong được scripts/lint.mjs soát; có lỗi thì gọi lại bước 2 kèm danh sách lỗi.
 * Hai cảnh kết do code thêm — Gemini không viết: "ask" (hỏi "question" của biên tập) rồi "outro" (logo + theo dõi).
 */
import { SCENES, fmtNews } from "./scenes.mjs";

/**
 * NGÂN SÁCH LỜI ĐỌC — ElevenLabs gói Free 10.000 ký tự/tháng. Lịch T2/T4/T6 ≈ 13 video/tháng
 * → 540 ký tự nội dung + ~140 ký tự 2 cảnh kết ≈ 680/video; tháng nhiều nhất 14 video ≈ 9.500 (chạy thử dùng giọng free).
 * ≈ 32 giây đọc nội dung → video ~45–50 giây. Lên 5 video/tuần thì giữa tháng hết ký tự → tự về giọng free.
 */
export const VOICE_BUDGET = 540;
/** Hai cảnh kết do code thêm: hỏi người xem (câu hỏi của biên tập), rồi logo + theo dõi (khớp lịch worker). */
export const askVoice = (question) => `${question} Bình luận cho Nexo biết nhé!`;
export const OUTRO_VOICE = "Theo dõi Nexo Studio để xem tin mới thứ Hai, Tư, Sáu nhé!";

/** Phong cách chuyển động — khoá khớp MOTIONS trong src/News/NewsVideo.tsx. */
export const MOTIONS = {
  NHANH: "trượt ngang dồn dập, lưới nền, phụ đề khối nhấn — tin nóng, cuộc đua, cạnh tranh, ra mắt gấp",
  MANH: "phóng to dội vào, vòng tròn lớn — con số gây sốc, kỷ lục, cú phạt, thương vụ lớn",
  DIEM_TINH: "lau từ dưới lên, chữ trượt lên nhẹ — chính sách, luật, phân tích, kinh tế",
  CONG_NGHE: "mở từ giữa, khung góc kỹ thuật — sản phẩm, mô hình AI, kiến trúc, repo mã nguồn",
  KE_CHUYEN: "loang tròn, chữ nghiêng nhẹ, sọc chéo — diễn biến, con người, câu chuyện hậu trường",
};

const list = (xs) => xs.map((t) => `- ${t}`).join("\n");

// ─── BƯỚC 1: BIÊN TẬP ────────────────────────────────────────────────────────
export const buildEditorPrompt = (newsItems, bannedTopics = [], recentTypes = []) => `Bạn là biên tập viên trưởng của Nexo Studio — kênh video dọc ~45 giây về công nghệ cho người
làm doanh nghiệp Việt Nam (chủ doanh nghiệp, quản lý, dân văn phòng, lập trình viên).
Mục tiêu: xem xong người xem HIỂU chuyện gì xảy ra, VÌ SAO nó quan trọng và NHỚ được 1–2 con số / ý chính.

## NHIỆM VỤ
Đọc danh sách tin, CHỌN MỘT tin đáng làm nhất, rồi soạn bản brief để biên kịch viết video.
Chưa viết kịch bản.

## TIN ĐẦU VÀO
${fmtNews(newsItems)}
${bannedTopics.length ? `\n## ĐÃ LÀM GẦN ĐÂY — KHÔNG CHỌN LẠI CÙNG SỰ KIỆN\n${list(bannedTopics)}\n` : ""}
## CÁCH CHỌN TIN (theo thứ tự ưu tiên)
1. Đang hot: có dòng "🔥 ĐANG VIRAL", hoặc NHIỀU bài khác nhau cùng nói về một sự kiện.
2. Có ích / có tác động cho người làm doanh nghiệp: tiền, công việc, công cụ mới dùng được ngay,
   rủi ro bảo mật, luật mới, cuộc đua của các ông lớn.
3. Có chi tiết cụ thể để kể: con số, tên, mốc thời gian, trích dẫn. Tin chỉ có ý kiến chung chung thì bỏ.
4. Bỏ qua: không phải công nghệ (dù viral), tin quảng cáo/khuyến mãi, tin đồn không nguồn, chính trị.
Tin quốc tế được chọn — sẽ viết lại bằng tiếng Việt, giữ tên riêng.
Repo GitHub được chọn khi nó hữu ích thật — video sẽ thành bài CHIA SẺ KIẾN THỨC về repo đó.

## BRIEF PHẢI CÓ
- "facts": 6–10 sự thật lấy NGUYÊN VĂN từ bài (dịch sát nếu tiếng Anh). Giữ nguyên con số và đơn vị
  như trong bài (không đổi USD sang VND, không làm tròn). Mỗi sự thật ghi số [N] bài chứa nó.
  Đây là nguồn DUY NHẤT biên kịch được dùng — sự thật nào không có ở đây thì video không được nói.
- "soWhat": vì sao người làm doanh nghiệp nên quan tâm — suy ra từ facts, không thêm dữ kiện mới.
- "hookOptions": 3 câu mở đầu khác kiểu nhau (con số gây sốc / mâu thuẫn bất ngờ / hệ quả trực tiếp
  với người xem), mỗi câu ≤ 12 từ, cụ thể, có chủ thể. Cấm mở bằng "Bạn có biết", "Hôm nay",
  "Tin nóng", "Cực sốc". Rồi chọn câu mạnh nhất vào "hook".
- "beats": 5–6 nhịp kể SAU cảnh mở đầu, mỗi nhịp MỘT ý, nối nhau thành câu chuyện có đầu có đuôi:
    tin tức    : chuyện gì xảy ra → bối cảnh (vì sao giờ mới xảy ra / ai liên quan) → chi tiết đắt nhất
                 (số liệu / so sánh) → nó hoạt động / diễn ra thế nào → tác động tới doanh nghiệp → chuyện gì tiếp theo
    repo GitHub: vấn đề nó giải quyết → nó làm được gì → cách dùng (các bước) → ai nên dùng → lưu ý (mới, giấy phép, độ ổn định)
  Mỗi nhịp gợi ý loại cảnh hợp nhất với DỮ LIỆU của nhịp đó (một số → stat; 2–4 số cùng đơn vị → bars;
  hai bên → versus/compare; trình tự → steps; lời ai đó → quote; ảnh → photo; điều cần làm → checklist;
  luồng / kiến trúc → canvas; tỷ lệ → donut/grid). Không có số thì không dùng cảnh số liệu.
  Các nhịp dùng loại cảnh KHÁC NHAU — mỗi tin một nhịp hình riêng, đừng theo khuôn của video trước.
- "takeaway": MỘT câu chốt người xem phải nhớ (cảnh chốt cuối video sẽ nói câu này).
- "question": MỘT câu hỏi ngắn (≤ 60 ký tự) hỏi ý kiến người xem về chính tin này, để họ bình luận.
  Cụ thể, dễ trả lời (vd "Công ty bạn có dám giao code cho AI tự vá?"). Không hỏi chung chung.
- "motion": phong cách chuyển động hợp TÍNH CHẤT tin nhất, chọn một khoá:
${Object.entries(MOTIONS).map(([k, v]) => `    ${k}: ${v}`).join("\n")}
${recentTypes.length ? `  Video gần nhất đã dùng: ${recentTypes[0]} — KHÔNG chọn lại phong cách đó.\n` : ""}

## ĐỊNH DẠNG ĐẦU RA — chỉ JSON hợp lệ, không markdown
{
  "pick": 3,                       // số [N] của bài chính
  "related": [5, 9],               // bài KHÁC nói CÙNG sự kiện (có thể rỗng)
  "kind": "news",                  // "news" | "repo"
  "whyPicked": "vì sao tin này hơn các tin còn lại",
  "topic": "Tiêu đề bài đăng Facebook, ≤ 90 ký tự, tiếng Việt có dấu",
  "storyKey": "3-5 từ khoá định danh sự kiện",
  "category": "AI",                // AI | BẢO MẬT | SẢN PHẨM | TÀI CHÍNH | CHÍNH SÁCH | MÃ NGUỒN MỞ
  "hashtags": ["#AI", "#Google"],  // 3-5 cái
  "facts": [ { "n": 3, "fact": "..." } ],
  "quotes": [ { "n": 3, "who": "...", "text": "..." } ],   // chỉ trích dẫn có thật trong bài, có thể rỗng
  "soWhat": "...",
  "hookOptions": ["...", "...", "..."],
  "hook": "...",
  "beats": [ { "idea": "ý của nhịp", "scene": "stat", "data": "dùng fact nào" } ],
  "takeaway": "...",
  "question": "...",
  "motion": "MANH"
}`;

// ─── BƯỚC 2: BIÊN KỊCH ───────────────────────────────────────────────────────
export const buildScriptPrompt = (brief, sources, opts = {}) => {
  const { recentTypes = [], problems = [] } = opts;
  const facts = (brief.facts || []).map((f) => `[${f.n}] ${f.fact}`);
  const quotes = (brief.quotes || []).map((q) => `[${q.n}] ${q.who}: "${q.text}"`);
  const beats = (brief.beats || []).map((b, i) => `${i + 1}. ${b.idea} → ${b.scene} (${b.data})`);

  return `Bạn là biên kịch + motion designer của Nexo Studio: video dọc ~45 giây, tin công nghệ cho người
làm doanh nghiệp Việt Nam. Người xem lướt Reels: 2 giây đầu quyết định họ ở lại hay đi; xem xong họ phải
hiểu chuyện, nhớ được 1–2 con số / ý chính, và có điều để bình luận.

## BRIEF CỦA BIÊN TẬP
- Loại: ${brief.kind === "repo" ? "REPO GITHUB — video chia sẻ kiến thức" : "TIN TỨC"}
- Hook: ${brief.hook}
- Vì sao quan trọng: ${brief.soWhat}
- Sự thật được phép dùng (DUY NHẤT các điều này):
${list(facts)}
${quotes.length ? `- Trích dẫn có thật:\n${list(quotes)}\n` : ""}- Dàn ý sau cảnh mở đầu:
${beats.join("\n")}
- Câu chốt (cảnh cuối của bạn): ${brief.takeaway}

## BÀI GỐC (để lấy tên riêng, nguồn, ngày, ảnh)
${fmtNews(sources, 900)}

${SCENES}

## ẢNH THẬT
Bài ghi "CÓ ẢNH" thì cảnh cover / headline / newscard / quote / photo được thêm "photo": N
(N = số [N] của bài) để hiện ảnh bìa bài đó kèm nhãn nguồn.
- Có bài "CÓ ẢNH" thì video PHẢI có 1–2 cảnh có ảnh (nên là cover và/hoặc một cảnh "photo").
- Mỗi số N chỉ dùng MỘT lần. Không đặt "photo" cho bài không ghi "CÓ ẢNH".
- Cảnh có ảnh thì chữ ngắn hơn: title cover ≤ 7 từ.

## LỜI ĐỌC ("voiceover") — quyết định chất lượng
- MỌI cảnh có "voiceover": 1–2 câu nói, tiếng Việt tự nhiên như người thật kể cho đồng nghiệp,
  câu ngắn, động từ mạnh. Không chào hỏi, không "trong video này", không "các bạn ơi".
- TỔNG ký tự voiceover mọi cảnh ≤ ${VOICE_BUDGET} (đếm cả dấu cách) — đây là giới hạn cứng vì giọng đọc
  tính tiền theo ký tự — nhưng cũng đừng viết quá ngắn: dưới ${VOICE_BUDGET - 120} ký tự là video cụt, người xem
  không đọng lại gì. Cảnh mở đầu ≤ 70 ký tự, mỗi cảnh sau 60–100 ký tự.
- Cảnh mở đầu: voiceover chính là câu hook (có thể chỉnh cho dễ nói).
- Lời và hình BỔ SUNG nhau: hình hiện con số / từ khoá, lời nói ý nghĩa của nó. Không đọc lại y chữ trên hình.
- Số đọc bằng CHỮ và nói tròn cho dễ nghe: "gần hai mươi tám nghìn sao", "sáu phẩy năm tỷ đô".
  Viết tắt đọc được thì giữ (AI, GPU, API); tên tiếng Anh giữ nguyên.
- Nói rõ nguồn khi đưa con số / khẳng định lớn: "theo Reuters", "Google cho biết".
- Cấm sáo rỗng: "cuộc cách mạng", "thay đổi cuộc chơi", "không thể tin nổi", "cực kỳ", "siêu".
- Giữa các cảnh có câu nối ("Nhưng", "Điều đáng nói là", "Vậy doanh nghiệp được gì?") để thành MỘT câu chuyện,
  không phải các câu rời.

## LUẬT KỊCH BẢN
1. 7–8 cảnh: cảnh 1 là "cover" (hook) → mỗi nhịp trong dàn ý một cảnh → cảnh CHỐT cuối cùng.
   Cảnh chốt: "headline" (kicker "ĐIỀU CẦN NHỚ" hoặc tương tự) hoặc "checklist" tóm 2–3 ý; voiceover nói
   câu chốt, kết bằng một câu trọn vẹn — KHÔNG kêu gọi theo dõi / bình luận (hệ thống tự thêm sau đó một
   cảnh hỏi người xem "${brief.question}" và một cảnh logo).
   KHÔNG viết cảnh "outro" hay "ask".
2. Chỉ dùng loại cảnh trong danh sách trên. Không lặp một loại quá 2 lần; hai cảnh liền nhau khác loại.
3. Mọi con số trên hình phải có NGUYÊN VĂN trong "Sự thật được phép dùng" (cùng giá trị, cùng đơn vị).
   Không tính toán ra số mới, không làm tròn, không bịa "series" cho ticker.
4. Chữ trên hình: ngắn, tiếng Việt có dấu đầy đủ, giọng bản tin kinh tế — chính xác, điềm tĩnh.
5. "accent" là MỘT từ có thật trong "title"; "highlightWords" là cụm có thật trong câu tương ứng.
6. "note" / "source" / "meta" ghi tên báo thật trong bài gốc.
7. "canvas" chỉ dùng khi có ý tưởng sơ đồ rõ ràng và đủ 8+ phần tử — không thì chọn loại dựng sẵn.
${recentTypes.length ? `8. Các video trước dùng: ${recentTypes.slice(0, 3).join(" | ")} — nếu hợp dữ liệu, đổi cách dựng khác đi.\n` : ""}${
    problems.length
      ? `\n## BẢN TRƯỚC BỊ LỖI — PHẢI SỬA HẾT\n${list(problems)}\n`
      : ""
  }
## ĐỊNH DẠNG ĐẦU RA — chỉ JSON hợp lệ, không markdown
{ "scenes": [ { "type":"cover", "seconds":4, "emoji":"🔒", "voiceover":"...", ... }, ... ] }`;
};
