/**
 * SOÁT KỊCH BẢN — những lỗi code bắt được chắc chắn, trả về câu tiếng Việt để đưa lại cho Gemini sửa.
 * Chạy test: node --test scripts/lint.test.mjs
 */
import { MIN_SCENE_SECONDS } from "../src/library/catalog.mjs";
import { VOICE_BUDGET } from "./prompts/freeform.mjs";

const TYPES = Object.keys(MIN_SCENE_SECONDS).filter((t) => t !== "outro" && t !== "ask"); // 2 cảnh kết do code thêm

/** Mọi cách đọc một chuỗi số: "27,673" → 27673 | 27.673; "6,5" → 65 | 6.5. */
const readings = (s) => {
  const t = String(s).replace(/^[+-]/, "");
  return [t.replace(/[.,]/g, ""), t.replace(/\./g, "").replace(",", "."), t.replace(/,/g, "")]
    .map(Number)
    .filter(Number.isFinite);
};
const numbersIn = (text) => String(text).match(/\d+(?:[.,]\d+)*/g) || [];

/** Tập mọi giá trị số xuất hiện trong bài gốc. */
export const sourceNumbers = (sources) =>
  new Set(sources.flatMap((n) => numbersIn(`${n.title} ${n.text} ${n.hot || ""}`).flatMap(readings)));

const has = (set, v) => readings(v).some((x) => set.has(x));

/** Số trên hình của một cảnh: [nhãn, giá trị]. Năm và số nhỏ (≤ 12) trong câu chữ bỏ qua. */
const screenNumbers = (s) => {
  const out = [];
  const add = (label, v) => v !== undefined && v !== null && v !== "" && out.push([label, v]);
  add("value", s.value);
  add("price", s.price);
  add("change", s.change);
  add("active", s.active);
  if (s.type === "grid") add("total", s.total);
  for (const k of ["a", "b"]) add(`${k}.value`, s[k]?.value);
  for (const it of [...(s.items || []), ...(s.points || [])]) if (it && typeof it === "object") add(it.label || "item", it.value);
  for (const v of s.series || []) add("series", v);
  for (const k of ["title", "text", "headline", "caption", "label", "delta", "excerpt"])
    for (const m of numbersIn(s[k] || ""))
      if (!(Number(m) <= 12 || /^(19|20)\d\d$/.test(m))) add(k, m);
  return out;
};

export function lintScript(script, sources) {
  const scenes = script.scenes || [];
  const p = [];
  if (scenes.length < 6 || scenes.length > 9) p.push(`Cần 7–8 cảnh (mở đầu + các nhịp + chốt), đang có ${scenes.length}.`);
  scenes.forEach((s, i) => i && s.type === scenes[i - 1].type && p.push(`Cảnh ${i} và ${i + 1} cùng loại "${s.type}" — đổi một cảnh.`));
  if (scenes[0]?.type !== "cover") p.push(`Cảnh 1 phải là "cover", đang là "${scenes[0]?.type}".`);

  const count = {};
  let chars = 0;
  const nums = sourceNumbers(sources);
  scenes.forEach((s, i) => {
    const at = `Cảnh ${i + 1} (${s.type})`;
    if (!TYPES.includes(s.type)) p.push(`${at}: loại cảnh không tồn tại. Chỉ dùng: ${TYPES.join(", ")}.`);
    count[s.type] = (count[s.type] || 0) + 1;
    const vo = String(s.voiceover || "").trim();
    if (!vo) p.push(`${at}: thiếu "voiceover".`);
    chars += vo.length;
    if (s.type === "cover" && s.accent && !String(s.title || "").includes(s.accent))
      p.push(`${at}: "accent" = "${s.accent}" không có trong title.`);
    if (s.photo !== undefined && !sources.some((n) => n._n === Number(s.photo) && n.image))
      p.push(`${at}: "photo": ${s.photo} không phải bài CÓ ẢNH trong bài gốc (${sources.filter((n) => n.image).map((n) => n._n).join(", ") || "không có"}).`);
    if (s.type === "canvas" && (s.elements || []).length < 8)
      p.push(`${at}: canvas chỉ có ${(s.elements || []).length} phần tử (cần ≥ 8) — vẽ thêm hoặc đổi loại cảnh.`);
    for (const [label, v] of screenNumbers(s))
      if (!has(nums, v)) p.push(`${at}: số ${v} (${label}) không có trong bài gốc — dùng đúng số trong "Sự thật".`);
  });
  for (const [t, n] of Object.entries(count)) if (n > 2) p.push(`Loại "${t}" lặp ${n} lần (tối đa 2).`);
  if (chars > VOICE_BUDGET)
    p.push(`Tổng voiceover ${chars} ký tự, vượt ngân sách ${VOICE_BUDGET} — cắt bớt ${chars - VOICE_BUDGET} ký tự.`);
  if (chars < VOICE_BUDGET - 160)
    p.push(`Tổng voiceover chỉ ${chars} ký tự — quá ngắn, người xem không đọng lại gì. Viết đủ ${VOICE_BUDGET - 120}–${VOICE_BUDGET}.`);
  return p;
}
