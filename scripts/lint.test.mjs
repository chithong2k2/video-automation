import { test } from "node:test";
import assert from "node:assert/strict";
import { lintScript } from "./lint.mjs";

const sources = [
  { _n: 24, image: "x.jpg", title: "Repo freefall hits 27,673 stars", text: "Raised $6.5 billion, 140 zero-day bugs in 2 weeks.", hot: "GitHub 27673 sao" },
];
const vo = "Câu đọc ngắn vừa đủ.";
const good = {
  scenes: [
    { type: "cover", title: "Google khoá chặt Titanium", accent: "khoá", photo: 24, voiceover: vo },
    { type: "stat", value: 140, unit: "lỗ hổng", label: "Lỗ hổng tìm thấy trong 2 tuần", voiceover: vo },
    { type: "kpis", items: [{ value: "27.673", label: "Sao" }, { value: "6,5", label: "Tỷ USD" }], voiceover: vo },
    { type: "headline", text: "Doanh nghiệp nên vá ngay trong năm 2026", voiceover: vo },
  ],
};

test("kịch bản đúng: không lỗi", () => assert.deepEqual(lintScript(good, sources), []));

test("bắt số bịa, thiếu lời, sai accent, sai cảnh đầu, vượt ngân sách", () => {
  const bad = structuredClone(good);
  bad.scenes[0] = { type: "headline", text: "Mở đầu", voiceover: "x".repeat(400) };
  bad.scenes[1].value = 150;
  bad.scenes[2].voiceover = "";
  bad.scenes[3].photo = 1; // số thứ tự sau khi lọc, không phải số gốc (lỗi run 50259241628)
  bad.scenes.push({ type: "cover", title: "Tiêu đề", accent: "khác", voiceover: vo });
  const p = lintScript(bad, sources).join("\n");
  for (const want of ['phải là "cover"', "số 150", 'Cảnh 3 (kpis): thiếu "voiceover"', '"khác" không có', "vượt ngân sách", '"photo": 1 không phải'])
    assert.ok(p.includes(want), `thiếu lỗi: ${want}\n${p}`);
});
