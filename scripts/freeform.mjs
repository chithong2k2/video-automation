#!/usr/bin/env node
/**
 * CHẾ ĐỘ TỰ DO — AI tự biên kịch + tự dựng graphic từ tin tức, có giọng đọc.
 *
 *   node scripts/freeform.mjs render out/beam-library.json
 *       → render một kịch bản có sẵn (không cần API key, không tạo voice)
 *
 *   node scripts/freeform.mjs voice out/beam-library.json
 *       → tạo voice + karaoke cho kịch bản đã có, ghi lại JSON rồi render
 *
 *   node scripts/freeform.mjs live
 *       → Exa tìm tin → Gemini viết kịch bản → voice → render
 *
 *   node scripts/freeform.mjs live --query "..." --out out/khac.mp4 --no-render
 */
import fs from "node:fs";
import path from "node:path";
import { execSync, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import axios from "axios";
import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { buildFreeformPrompt, VISUAL_DIRECTIONS } from "./prompts/freeform.mjs";
import { buildBrainstormPrompt, buildScriptPrompt } from "./prompts/brainstorm.mjs";
import { minSceneSeconds } from "../src/library/catalog.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXA_API_KEY = process.env.EXA_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const PYTHON_BIN = process.env.PYTHON_BIN || "python";
// Khớp SLOTS trong worker/src/index.js (T2/T4/T6 20:00). Đổi lịch thì đổi cả dòng này.
const OUTRO_SUB = "Tin công nghệ mới mỗi Thứ 2 · 4 · 6";

const args = process.argv.slice(2);
const mode = args[0] || "render";
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};

// ─── Nguồn tin: Exa (VN + quốc tế) + Hacker News + GitHub ───────────────────
const EXA = { headers: { "x-api-key": EXA_API_KEY, "Content-Type": "application/json" }, timeout: 45000 };
const daysAgo = (d) => new Date(Date.now() - d * 864e5).toISOString();
const NEWS_QUERIES = [
  ["tin công nghệ AI nổi bật nhất", 8], // báo Việt Nam
  ["biggest technology and AI news", 10], // báo quốc tế
];

async function exaSearch(query, numResults) {
  const { data } = await axios.post(
    "https://api.exa.ai/search",
    { query, numResults, type: "auto", category: "news", startPublishedDate: daysAgo(3), contents: { text: { maxCharacters: 900 } } },
    EXA
  );
  return data.results || [];
}

/** Nội dung trang cho URL bất kỳ (bài Hacker News, repo GitHub) — Exa tự crawl. */
async function exaContents(urls) {
  if (!urls.length) return [];
  const { data } = await axios.post("https://api.exa.ai/contents", { urls, text: { maxCharacters: 900 } }, EXA);
  return data.results || [];
}

/** Đang viral trong giới công nghệ: bài trang nhất Hacker News điểm cao nhất. */
async function hackerNewsHot(n = 4) {
  const { data } = await axios.get("https://hn.algolia.com/api/v1/search", {
    params: { tags: "front_page", hitsPerPage: 30 },
    timeout: 15000,
  });
  return (data.hits || [])
    .filter((h) => h.url)
    .sort((a, b) => b.points - a.points)
    .slice(0, n)
    .map((h) => ({ url: h.url, title: h.title, hot: `Hacker News ${h.points} điểm · ${h.num_comments} bình luận` }));
}

/** Repo mới trong 7 ngày được nhiều sao nhất (GitHub không có API "trending" chính thức). */
async function githubHot(n = 3) {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  const { data } = await axios.get("https://api.github.com/search/repositories", {
    params: { q: `created:>${daysAgo(7).slice(0, 10)}`, sort: "stars", order: "desc", per_page: n },
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    timeout: 15000,
  });
  return (data.items || []).map((r) => ({
    url: r.html_url,
    title: `${r.full_name}: ${r.description || ""}`,
    hot: `GitHub ${r.stargazers_count} sao trong 7 ngày (repo mã nguồn mở)`,
  }));
}

const toItem = (r, extra = {}) => ({
  title: r.title || extra.title || "",
  text: r.text || extra.title || "",
  url: r.url,
  source: new URL(r.url).hostname.replace(/^www\./, ""),
  publishedDate: (r.publishedDate || "").slice(0, 10),
  image: r.image || "", // ảnh bìa bài (og:image), không phải bài nào cũng có
  hot: extra.hot || "",
});

/**
 * Gom tin từ nhiều nguồn; nguồn nào lỗi thì bỏ qua nguồn đó. Bài "hot" (HN, GitHub) đứng đầu.
 * --query "..." thì chỉ tìm Exa theo câu đó (chạy tay).
 */
async function fetchNews(query) {
  if (!EXA_API_KEY) throw new Error("Thiếu EXA_API_KEY");
  const queries = query ? [[query, 10]] : NEWS_QUERIES;
  const settled = await Promise.allSettled([
    ...queries.map(([q, n]) => exaSearch(q, n)),
    query ? Promise.resolve([]) : hackerNewsHot(),
    query ? Promise.resolve([]) : githubHot(),
  ]);
  const [hn, gh] = settled.slice(-2).map((r) => (r.status === "fulfilled" ? r.value : []));
  const searched = settled.slice(0, -2).flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  settled.forEach((r) => r.status === "rejected" && console.warn(`⚠️ Nguồn tin lỗi: ${r.reason?.message}`));

  const hotList = [...hn, ...gh];
  let crawled = [];
  try {
    crawled = await exaContents(hotList.map((h) => h.url));
  } catch (e) {
    console.warn(`⚠️ Exa contents lỗi: ${e.message} — dùng tiêu đề thay nội dung`);
  }
  const hot = hotList.map((h) => toItem(crawled.find((c) => c.url === h.url) || { url: h.url }, h));

  const seen = new Set();
  const items = [...hot, ...searched.map((r) => toItem(r))]
    .filter((n) => n.url && !seen.has(n.url) && seen.add(n.url))
    .slice(0, 24);
  if (!items.length) throw new Error("Không nguồn nào trả về tin");
  console.log(
    `🔍 ${items.length} bài · Exa ${searched.length} · Hacker News ${hn.length} · GitHub ${gh.length} · ` +
      `${items.filter((n) => n.image).length} bài có ảnh bìa`
  );
  return items;
}

// ─── Ảnh minh hoạ: tải ảnh bìa bài báo về public/ trước khi render ──────────
const PHOTO_DIR = path.join(ROOT, "public", "photos");
const PHOTO_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * Cảnh có "photo": N (số thứ tự bài [N]) -> tải ảnh bìa bài đó, thay bằng đường dẫn
 * trong public/ + "photoCredit". Tải lỗi / ảnh quá nhỏ (logo, ảnh giữ chỗ) thì bỏ ảnh,
 * cảnh vẫn dựng bình thường với emoji. Render không bao giờ phải gọi mạng.
 */
async function attachPhotos(script, news) {
  fs.rmSync(PHOTO_DIR, { recursive: true, force: true });
  let made = 0;
  const used = new Set(); // một ảnh chỉ hiện một lần (AI hay gắn cùng ảnh cho cover + photo)
  for (const [i, s] of (script.scenes || []).entries()) {
    if (s.photo == null) continue;
    const item = news[Number(s.photo) - 1];
    delete s.photo;
    if (!item?.image) continue;
    if (used.has(item.image)) {
      console.warn(`   ↺ Cảnh ${i + 1}: bỏ ảnh trùng (${item.source})`);
      continue;
    }
    used.add(item.image);
    try {
      const res = await axios.get(item.image, {
        responseType: "arraybuffer",
        timeout: 15000,
        maxContentLength: 8e6,
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      const ext = PHOTO_TYPES[String(res.headers["content-type"]).split(";")[0].trim()];
      if (!ext || res.data.byteLength < 15000) throw new Error(`bỏ (${res.headers["content-type"]}, ${res.data.byteLength}B)`);
      fs.mkdirSync(PHOTO_DIR, { recursive: true });
      const name = `s${String(i + 1).padStart(2, "0")}.${ext}`;
      fs.writeFileSync(path.join(PHOTO_DIR, name), Buffer.from(res.data));
      s.photo = `photos/${name}`;
      s.photoCredit = item.source;
      made++;
    } catch (e) {
      console.warn(`   ⚠️ Ảnh cảnh ${i + 1} (${item.source}): ${e.message}`);
    }
  }
  console.log(`🖼️ Gắn ${made} ảnh minh hoạ`);
}

// ─── Gemini: brainstorm -> chọn -> viết kịch bản ────────────────────────────
/**
 * Danh sách model KHÔNG hardcode cứng.
 * Bài học 2026-10-18: "gemini-2.5-flash" và "gemini-2.0-flash" trả 404
 * "no longer available to new users" -> chuỗi fallback 3 model thực chất chỉ có 1.
 * Giờ tự hỏi ListModels lúc chạy, nên model mới/chết không làm hỏng pipeline.
 */
const PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const DEAD_MODEL_HINTS = /embedding|aqa|image|tts|veo|imagen|learnlm/i;

const envList = (name) =>
  String(process.env[name] || "")
    .split("||")
    .map((t) => t.trim())
    .filter(Boolean);

/** Hỏi Google xem tài khoản này thật sự gọi được model nào. */
async function listUsableModels() {
  try {
    const { data } = await axios.get(
      "https://generativelanguage.googleapis.com/v1beta/models",
      { params: { key: GEMINI_API_KEY, pageSize: 200 }, timeout: 15000 }
    );
    return (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => String(m.name).replace(/^models\//, ""))
      .filter((n) => !DEAD_MODEL_HINTS.test(n));
  } catch (e) {
    console.warn(`⚠️ Không lấy được danh sách model: ${e.message}`);
    return [];
  }
}

const isTransient = (e) => /\[(503|429|500)\]|high demand|overloaded|timeout/i.test(e.message);
const isGone = (e) => /\[404\]|no longer available|not found/i.test(e.message);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Gọi Gemini, tự tìm model còn sống, thử lại khi lỗi tạm thời. */
async function callGemini(prompt, label) {
  if (!GEMINI_API_KEY) throw new Error("Thiếu GEMINI_API_KEY");
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

  const discovered = await listUsableModels();
  const preferred = discovered
    .filter((n) => /flash/i.test(n))
    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  const rest = discovered.filter((n) => !preferred.includes(n));

  const candidates = [
    ...new Set([PRIMARY_MODEL, ...envList("GEMINI_MODELS"), ...preferred, ...rest]),
  ];
  if (!candidates.length) candidates.push(PRIMARY_MODEL);

  let last = null;
  for (const name of candidates) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`📡 Gemini [${name}] · ${label}${attempt > 1 ? ` (lần ${attempt})` : ""}...`);
        const model = genAI.getGenerativeModel({ model: name });
        const res = await model.generateContent(prompt);
        const raw = res.response.text().replace(/```json|```/g, "").trim();
        return JSON.parse(raw);
      } catch (e) {
        last = e;
        const msg = e.message.split("\n")[0].slice(0, 110);
        console.warn(`⚠️ [${name}] ${msg}`);

        if (isGone(e)) break; // model chết -> thử model khác ngay
        if (!isTransient(e)) break; // JSON hỏng / lỗi khác -> thử model khác

        if (attempt < 2) await sleep(attempt * 6000);
      }
    }
  }
  throw new Error(
    `Gemini thất bại ở bước "${label}" — đã thử ${candidates.length} model. Cuối: ${
      last ? last.message.split("\n")[0] : "?"
    }`
  );
}

/** BƯỚC 1 — nghĩ ra 5 phương án dựng hình, chưa viết kịch bản. */
async function brainstormConcepts(newsItems, banned, recentTypes) {
  const out = await callGemini(
    buildBrainstormPrompt(newsItems, banned, recentTypes),
    "brainstorm"
  );

  const concepts = Array.isArray(out.concepts) ? out.concepts : [];
  if (concepts.length < 4) {
    throw new Error(`Brainstorm chỉ ra ${concepts.length} phương án (cần ≥4)`);
  }

  const spines = concepts.map((c) => (c.spine || []).join(","));
  const distinct = new Set(spines).size;
  if (distinct < 4) {
    console.warn(
      `⚠️ 5 phương án nhưng chỉ có ${distinct} bộ xương khác nhau — brainstorm hơi trùng.`
    );
  }

  const usesCanvas = concepts.filter((c) => (c.spine || []).includes("canvas")).length;
  if (usesCanvas < 2) {
    console.warn(`⚠️ Chỉ ${usesCanvas} phương án dùng canvas (nên có ≥2).`);
  }

  console.log(`💡 Brainstorm: ${concepts.length} phương án · ${distinct} bộ xương khác nhau`);
  if (out.keyFact) console.log(`   Điều phải nhớ: ${out.keyFact}`);
  for (const c of concepts) {
    console.log(`   ${c.id}. ${c.label} — ${(c.spine || []).join(" > ")}`);
    console.log(`      ${c.angle}`);
  }
  return out;
}

/** BƯỚC 2 — chấm điểm, chọn phương án, rồi viết kịch bản đầy đủ. */
async function writeScript(newsItems, brainstorm, recentTypes) {
  const script = await callGemini(
    buildScriptPrompt(newsItems, brainstorm, recentTypes),
    "kịch bản"
  );

  if (!Array.isArray(script.scenes) || !script.scenes.length) {
    throw new Error("JSON không có scenes");
  }

  script.metadata = script.metadata || {};
  script.brainstorm = brainstorm;
  script.decision = script.decision || {};

  const d = script.decision;
  const chosen = brainstorm.concepts.find((c) => c.id === d.chosen);
  console.log(
    `🎯 Chọn phương án ${d.chosen}${chosen ? ` — ${chosen.label}` : ""}${
      Array.isArray(d.merged) && d.merged.length > 1 ? ` (lai ${d.merged.join("+")})` : ""
    }`
  );
  if (Array.isArray(d.scores)) {
    for (const s of d.scores) {
      const c = brainstorm.concepts.find((x) => x.id === s.id);
      const mark = s.id === d.chosen ? " ←" : "";
      console.log(
        `   ${s.id}. ${(c?.label || "?").padEnd(14)} ` +
          `hợp ${s.dungHop} · rõ ${s.roRang} · mới ${s.moi} · khả thi ${s.khaThi} = ${s.total}${mark}`
      );
    }
  }
  if (d.why) console.log(`   Vì sao: ${d.why}`);

  script.metadata.concept = script.metadata.concept || chosen?.label || "";
  console.log(`✅ ${script.scenes.length} cảnh · ${script.metadata?.topic || ""}`);
  console.log(`   ${script.scenes.map((s) => s.type).join(" > ")}`);

  const tally = script.scenes.reduce((m, s) => ((m[s.type] = (m[s.type] || 0) + 1), m), {});
  const overused = Object.entries(tally).filter(([t, n]) => n >= 3 && t !== "canvas");
  if (overused.length) {
    console.warn(
      `⚠️ Lặp cảnh trong cùng video: ${overused
        .map(([t, n]) => `${t}×${n}`)
        .join(", ")} — sẽ trông đơn điệu.`
    );
  }
  if (!tally.canvas) {
    console.warn("⚠️ Không có cảnh canvas nào — video sẽ không có hình tự bố cục.");
  }
  const bumped = enforceMinimums(script);
  if (bumped.length) {
    console.warn(`⏱️ Nâng thời lượng tối thiểu: ${bumped.join(" · ")}`);
  }
  return script;
}

/** Đường thủ công: ép một hướng cố định bằng --direction (bỏ qua brainstorm). */
async function writeScriptForced(newsItems, banned, recentTypes, dirKey) {
  const direction = VISUAL_DIRECTIONS.find((d) => d.key === dirKey);
  if (!direction) {
    throw new Error(
      `Không có hướng "${dirKey}". Chọn: ${VISUAL_DIRECTIONS.map((d) => d.key).join(", ")}`
    );
  }
  console.log(`🎨 Ép hướng: ${direction.name} (${direction.key})`);

  const script = await callGemini(
    buildFreeformPrompt(newsItems, banned, { direction, recentTypes }),
    "kịch bản (ép hướng)"
  );
  if (!Array.isArray(script.scenes) || !script.scenes.length) {
    throw new Error("JSON không có scenes");
  }
  script.metadata = script.metadata || {};
  script.metadata.concept = direction.name;
  console.log(`✅ ${script.scenes.length} cảnh · ${script.metadata?.topic || ""}`);
  console.log(`   ${script.scenes.map((s) => s.type).join(" > ")}`);
  const bumped = enforceMinimums(script);
  if (bumped.length) {
    console.warn(`⏱️ Nâng thời lượng tối thiểu: ${bumped.join(" · ")}`);
  }
  return script;
}

// ─── Voice: edge-tts cho từng cảnh + word boundary để karaoke ───────────────
const VOICE_DIR = path.join(ROOT, "public", "voice");

/**
 * ÉP SÀN thời lượng mỗi cảnh theo loại primitive (bảng MIN_SCENE_SECONDS trong
 * src/library/catalog.mjs).
 *
 * Vì sao: animation mỗi cảnh cần ~2–3 giây để chạy xong, sau đó hình phải đứng
 * yên một nhịp để người xem KỊP ĐỌC. Nếu AI khai "seconds" thấp hơn sàn — hoặc
 * giọng đọc ngắn hơn — cảnh bị fade thoát khi nội dung còn đang bay, người xem
 * không đọc được gì. Prompt đã cảnh báo, đây là lớp bắt buộc phía sau.
 *
 * Trả về danh sách cảnh đã nâng (để log — nhiều cảnh bị nâng = prompt cần siết).
 */
function enforceMinimums(script) {
  const bumped = [];
  for (const s of script.scenes || []) {
    const min = minSceneSeconds(s.type);
    const cur = Number(s.seconds);
    if (!Number.isFinite(cur) || cur < min) {
      bumped.push(`${s.type} ${Number.isFinite(cur) ? cur : "(thiếu khai)"}s → ${min}s`);
      s.seconds = min;
    }
  }
  return bumped;
}

function ttsScene(text, index) {
  fs.mkdirSync(VOICE_DIR, { recursive: true });
  fs.mkdirSync(path.join(ROOT, "out"), { recursive: true });

  const name = `s${String(index + 1).padStart(2, "0")}`;
  const txt = path.join(ROOT, "out", `tts_${name}.txt`);
  const mp3 = path.join(VOICE_DIR, `${name}.mp3`);
  const sub = path.join(VOICE_DIR, `${name}.json`);

  fs.writeFileSync(txt, text, "utf8");
  execSync(`${PYTHON_BIN} scripts/tts.py "${txt}" "${mp3}" "${sub}"`, {
    cwd: ROOT,
    stdio: "inherit",
  });

  const words = JSON.parse(fs.readFileSync(sub, "utf8"));
  const dur = words.length ? words[words.length - 1].end : 0;
  if (!words.length || dur <= 0) {
    throw new Error("edge-tts trả về 0 từ — coi như thất bại");
  }
  return {
    audio: `voice/${name}.mp3`,
    words: words.map((w) => ({ w: w.word, s: w.start, e: w.end })),
    dur,
  };
}

/** edge-tts hay bị máy chủ ngắt (no audio / 1006), nhất là trên runner GitHub -> thử lại, chờ 3/6/12/24s. */
async function ttsSceneRetry(text, index) {
  const TRIES = 5;
  let last;
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    try {
      return ttsScene(text, index);
    } catch (e) {
      last = e;
      if (attempt < TRIES) {
        console.warn(`   ↻ lỗi (${e.message.split("\n")[0].slice(0, 60)}) — thử lại ${attempt + 1}/${TRIES}`);
        await sleep(3000 * 2 ** (attempt - 1));
      }
    }
  }
  throw last;
}

/** Số thứ tự (từ 1) các cảnh không có lời đọc. */
const missingVoice = (script) =>
  (script.scenes || []).flatMap((s, i) => (String(s.voiceover || "").trim() ? [] : [i + 1]));

/**
 * Sinh giọng cho mọi cảnh có "voiceover".
 * Scene tự dài ra nếu giọng đọc dài hơn thời lượng khai báo — không bao giờ cắt cụt câu.
 */
async function addVoice(script) {
  const scenes = script.scenes || [];
  let made = 0;

  for (let i = 0; i < scenes.length; i++) {
    const text = String(scenes[i].voiceover || "").trim();
    if (!text) continue;

    if (i > 0) await sleep(1200);
    process.stdout.write(`🎙️ Cảnh ${i + 1}: "${text.slice(0, 52)}…" `);
    const { audio, words, dur } = await ttsSceneRetry(text, i);
    scenes[i].audio = audio;
    scenes[i].words = words;
    // Ba sàn cùng lúc: sàn theo loại cảnh > khai báo của AI > giọng đọc thật
    // (giọng đọc dài hơn khai báo thì cảnh tự dài ra — không bao giờ cắt cụt câu).
    scenes[i].seconds = Math.max(
      minSceneSeconds(scenes[i].type),
      Number(scenes[i].seconds) || 4,
      Number((dur + (i === scenes.length - 1 ? 0.6 : 0.3)).toFixed(2))
    );
    console.log(`→ ${dur.toFixed(2)}s, ${words.length} từ`);
    made++;
  }

  if (!made) {
    console.warn('⚠️ Không cảnh nào có "voiceover" — video sẽ không có tiếng.');
  }
  return script;
}

// ─── Đăng bài: GitHub Release CDN + webhook Activepieces ─────────────────────
const WEBHOOK = process.env.ACTIVEPIECES_WEBHOOK_URL;
const REPO = process.env.RELEASE_REPO || "chithong2k2/video-automation";
/** out/video.mp4 -> out/video-cover.jpg (ảnh bìa Reel, render() tạo). */
const coverOf = (videoPath) => videoPath.replace(/\.mp4$/i, "") + "-cover.jpg";

function uploadToRelease(videoPath, script) {
  const tag = `v${Date.now()}`;
  const topic = (script.metadata?.topic || "Video Nexo Studio").replace(/["\r\n]/g, " ");
  const storyKey = (script.metadata?.storyKey || "").replace(/["\r\n]/g, " ");
  const dirKey = (script.metadata?.concept || "").replace(/["\r\n]/g, " ");
  const types = (script.scenes || [])
    .map((s) => s.type)
    .filter(Boolean)
    .join(",");
  const notes = [
    `TOPIC: ${topic} :: ${storyKey}`,
    `CONCEPT: ${dirKey}`,
    `TYPES: ${types}`,
    `Automated daily video`,
  ].join("\n");

  console.log("☁️ Upload lên GitHub Release...");
  const cover = coverOf(videoPath);
  const hasCover = fs.existsSync(cover);
  // execFileSync + mảng tham số: chữ do AI viết ($, `) không bị shell diễn giải
  execFileSync(
    "gh",
    [
      "release", "create", tag, `${videoPath}#video.mp4`,
      ...(hasCover ? [`${cover}#cover.jpg`] : []),
      "--title", `Daily Video ${new Date().toISOString().slice(0, 10)}`,
      "--notes", notes,
      "--repo", REPO,
    ],
    { cwd: ROOT, stdio: "inherit" }
  );
  const base = `https://github.com/${REPO}/releases/download/${tag}`;
  const url = `${base}/video.mp4`;
  const coverUrl = hasCover ? `${base}/cover.jpg` : "";
  console.log("✅ CDN:", url, coverUrl);
  return { url, coverUrl };
}

async function triggerWebhook({ url: videoUrl, coverUrl }, script) {
  if (!WEBHOOK) {
    console.warn("⚠️ Thiếu ACTIVEPIECES_WEBHOOK_URL — video đã render nhưng KHÔNG được đăng.");
    return false;
  }
  const scenes = script.scenes || [];
  const cta =
    [...scenes].reverse().find((s) => s.cta)?.cta || "Theo dõi Nexo Studio";
  const tags = script.metadata?.hashtags || ["#nexostudio", "#congnghe"];

  console.log("🔔 Gửi Activepieces...");
  await axios.post(WEBHOOK, {
    videoUrl,
    coverUrl, // ảnh bìa Reel 1080x1920 (jpg); rỗng nếu render bìa lỗi
    title: script.metadata?.topic || "Video Nexo Studio",
    hashtags: Array.isArray(tags) ? tags.join(" ") : tags,
    cta,
    timestamp: new Date().toISOString(),
  });
  console.log("✅ Đã đăng.");
  return true;
}

async function publish(videoPath, script) {
  await triggerWebhook(uploadToRelease(videoPath, script), script);
}

// ─── Render ──────────────────────────────────────────────────────────────────
function render(scriptPath, outPath) {
  const abs = path.resolve(ROOT, scriptPath);
  if (!fs.existsSync(abs)) throw new Error(`Không thấy ${abs}`);
  const script = JSON.parse(fs.readFileSync(abs, "utf8"));
  // Remotion đọc lại JSON từ đĩa (--props), nên ép sàn xong phải GHI LẠI mới ăn.
  const bumped = enforceMinimums(script);
  // Cảnh cuối LUÔN là logo + kêu theo dõi — AI quên thì tự thêm.
  script.brand = script.brand || "NEXO STUDIO";
  const last = (script.scenes || [])[(script.scenes || []).length - 1];
  if (!last || !["endcard", "outro", "brandendcard"].includes(String(last.type).toLowerCase())) {
    script.scenes.push({
      type: "outro",
      seconds: 4.5,
      cta: "Theo dõi để không bỏ lỡ tin công nghệ",
      contact: "nexostudio.vn",
    });
    bumped.push("+outro (tự thêm cảnh kết logo)");
  }
  // Dòng phụ cảnh cuối do code đặt (khớp lịch worker T2/T4/T6), AI hay viết sai "mỗi ngày".
  const end = script.scenes[script.scenes.length - 1];
  if (end.sub !== OUTRO_SUB) {
    end.sub = OUTRO_SUB;
    bumped.push("sub outro theo lịch");
  }
  if (bumped.length) {
    fs.writeFileSync(abs, JSON.stringify(script, null, 2), "utf8");
    console.warn(`⏱️ Nâng thời lượng tối thiểu: ${bumped.join(" · ")} (đã ghi lại ${scriptPath})`);
  }
  const seconds = (script.scenes || []).reduce((n, s) => n + (s.seconds || 4), 0);
  console.log(`🎬 ${script.scenes.length} cảnh · ${seconds.toFixed(1)}s → ${outPath}`);

  const remotion = (...a) =>
    execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["remotion", ...a], {
      cwd: ROOT,
      stdio: "inherit",
      shell: process.platform === "win32", // Windows: npx là .cmd, cần shell
    });
  remotion("render", "src/index.ts", "NewsVideo", outPath, `--props=${scriptPath}`, "--concurrency=4");
  console.log(`✅ Xong: ${outPath}`);

  // Ảnh bìa Reel: cuối cảnh mở đầu (chữ + ảnh đã hiện đủ), ẩn phụ đề và thanh tiến trình.
  const coverProps = abs.replace(/\.json$/i, "") + ".cover.json";
  fs.writeFileSync(coverProps, JSON.stringify({ ...script, still: true }), "utf8");
  const coverFrame = Math.min(60, Math.round((script.scenes[0].seconds || 4) * 30) - 2);
  remotion("still", "src/index.ts", "NewsVideo", coverOf(outPath), `--frame=${coverFrame}`, `--props=${coverProps}`, "--image-format=jpeg");
  console.log(`🖼️ Bìa: ${coverOf(outPath)}`);
}

const save = (script, file = "out/freeform-script.json") => {
  fs.writeFileSync(path.resolve(ROOT, file), JSON.stringify(script, null, 2), "utf8");
  console.log(`📝 Kịch bản: ${file}`);
  return file;
};

// ─── Main ────────────────────────────────────────────────────────────────────
(async () => {
  if (mode === "render") {
    const file = args[1] || "out/freeform-script.json";
    render(file, flag("out", "out/freeform.mp4"));
    return;
  }

  if (mode === "voice") {
    const file = args[1];
    if (!file) {
      throw new Error("Thiếu đường dẫn JSON: node scripts/freeform.mjs voice out/x.json");
    }
    const script = JSON.parse(fs.readFileSync(path.resolve(ROOT, file), "utf8"));
    await addVoice(script);
    save(script, file);
    if (!args.includes("--no-render")) render(file, flag("out", "out/freeform.mp4"));
    return;
  }

  if (mode === "live") {
    const news = await fetchNews(flag("query", ""));

    const banned = envList("RECENT_TOPICS");
    const recentTypes = envList("RECENT_TYPES");
    const forced = flag("direction", "").trim().toUpperCase();

    // Đường mặc định: AI tự nghĩ 5 phương án -> chấm điểm -> chọn -> viết.
    // --direction: ép một hướng cố định, bỏ qua brainstorm.
    const bs = forced ? null : await brainstormConcepts(news, banned, recentTypes);
    let script;
    // Gemini đôi khi quên "voiceover" ở vài cảnh -> cảnh câm, không phụ đề (run 50213331463).
    for (let attempt = 1; ; attempt++) {
      script = forced
        ? await writeScriptForced(news, banned, recentTypes, forced)
        : await writeScript(news, bs, recentTypes);
      const mute = missingVoice(script);
      if (!mute.length) break;
      if (attempt >= 3) throw new Error(`Cảnh ${mute.join(", ")} vẫn thiếu voiceover sau 3 lần viết`);
      console.warn(`⚠️ Cảnh ${mute.join(", ")} thiếu voiceover — viết lại kịch bản (${attempt + 1}/3)`);
    }
    await attachPhotos(script, news);
    await addVoice(script);
    const jsonPath = save(script, flag("json", "out/freeform-script.json"));

    const total = (script.scenes || []).reduce((n, s) => n + (s.seconds || 4), 0);
    const words = (script.scenes || []).reduce(
      (n, s) => n + String(s.voiceover || "").trim().split(/\s+/).filter(Boolean).length,
      0
    );
    console.log(
      `📊 Tổng thời lượng: ${total.toFixed(1)}s · ${script.scenes.length} cảnh · ${words} từ`
    );
    if (total > 56) {
      console.warn(
        `⚠️ Video ${total.toFixed(1)}s — vượt trần 55s (${words} từ). Giảm lời thoại hoặc bớt cảnh.`
      );
    }

    if (args.includes("--dry-run")) {
      console.log("🧪 Dry run — không render, không đăng.");
      return;
    }
    if (args.includes("--no-render")) return;

    const out = flag("out", "out/freeform.mp4");
    render(jsonPath, out);
    if (!args.includes("--no-publish")) await publish(out, script);
    return;
  }

  console.error("Dùng: node scripts/freeform.mjs [render <file> | voice <file> | live]");
  process.exit(1);
})().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});
