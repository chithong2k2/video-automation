/**
 * THỜI LƯỢNG TỐI THIỂU (giây) của mọi loại cảnh trong src/News/scenes.tsx.
 *
 * File .mjs thuần để cả Node (pipeline) lẫn prompt đều import được.
 * Mỗi cảnh cần ~2 giây để animation chạy xong, rồi đứng yên một nhịp cho người xem
 * ĐỌC. AI khai "seconds" thấp hơn mức này thì pipeline tự nâng lên.
 */
export const MIN_SCENE_SECONDS = {
  cover: 4,
  headline: 3.5,
  stat: 4,
  bars: 4.5,
  versus: 4,
  compare: 5,
  steps: 5,
  quote: 3.5,
  grid: 5,
  canvas: 4.5,
  donut: 4.5,
  line: 5,
  ticker: 4.5,
  kpis: 5,
  checklist: 5,
  newscard: 4.5,
  photo: 4,
  ask: 4.5, // code thêm (câu hỏi người xem) — Gemini không viết
  outro: 4,
};

/** Sàn thời lượng cho một loại cảnh. Loại lạ (AI bịa type) vẫn có sàn 3,5s. */
export const minSceneSeconds = (type) =>
  MIN_SCENE_SECONDS[String(type ?? "").toLowerCase()] ?? 3.5;

/** Bảng "loại cảnh → thời lượng tối thiểu" để chèn vào prompt — sinh từ dữ liệu. */
export const renderMinimums = () =>
  `## THỜI LƯỢNG TỐI THIỂU MỖI CẢNH — pipeline TỰ ÉP

${Object.entries(MIN_SCENE_SECONDS)
  .map(([t, s]) => `${t} ${String(s).replace(".", ",")}s`)
  .join(" · ")}

Cứ khai báo từ mức này trở lên là an toàn. Khai thấp hơn thì cảnh bị nâng lên và
TỔNG thời lượng video phình ra.`;
