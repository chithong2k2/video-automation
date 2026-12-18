import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BODY, BRAND, DISPLAY, INK, PAD, SCHEMES, Scheme, WHITE, pop, prog, sticker, wobble } from "./theme";
import { EMOJI, Scene, normalize } from "./scenes";

type Word = { w: string; s: number; e: number };
export type NewsScene = { type: string; seconds?: number; audio?: string; words?: Word[]; emoji?: string; [k: string]: any };
/** still: render ảnh bìa — ẩn phụ đề và thanh tiến trình. */
export type NewsScript = { brand?: string; metadata?: { category?: string }; scenes: NewsScene[]; still?: boolean };

const TRANS = 10; // số frame chuyển cảnh (cảnh cũ nằm dưới trong lúc cảnh mới loang ra)
const frames = (s: NewsScene, fps: number) => Math.max(1, Math.round((s.seconds ?? 4) * fps));

/** Tổng số frame của kịch bản (cho calculateMetadata). */
export const newsFrames = (script?: NewsScript, fps = 30) =>
  Math.max(1, (script?.scenes || []).reduce((n, s) => n + frames(s, fps), 0));

const schemeOf = (type: string, i: number): Scheme => (type === "outro" ? BRAND : SCHEMES[i % SCHEMES.length]);

/**
 * Khung chung kiểu meme: mỗi cảnh một nền màu rực + hình trang trí + emoji sticker.
 * Vùng: header 0–200 · nội dung 220–1300 · phụ đề 1360+ · trang trí đáy.
 */
export const NewsVideo: React.FC<NewsScript> = (script) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let acc = 0;
  const timed = (script?.scenes || []).map((raw, i) => {
    const s = normalize(raw);
    const item = { s, raw, from: acc, dur: frames(raw, fps), k: schemeOf(s.type, i) };
    acc += item.dur;
    return item;
  });
  const cur = timed.find((t) => frame >= t.from && frame < t.from + t.dur) || timed[timed.length - 1];

  return (
    <AbsoluteFill style={{ backgroundColor: cur?.k.bg || BRAND.bg, fontFamily: BODY }}>
      {timed.map(({ s, raw, from, dur, k }, i) => (
        <Sequence key={i} from={from} durationInFrames={dur + TRANS} premountFor={fps} name={`${i + 1}. ${s.type}`}>
          {raw.audio && <Audio src={staticFile(String(raw.audio))} />}
          <SceneLayer k={k} reveal={i > 0} seed={i}>
            <div
              style={{
                position: "absolute",
                top: 220,
                bottom: 620,
                left: PAD,
                right: PAD,
                display: "flex",
                flexDirection: "column",
                justifyContent: "safe center",
              }}
            >
              <Scene s={s} dur={dur} k={k} />
            </div>
            <IconBadge emoji={raw.emoji || EMOJI[s.type] || "📌"} k={k} seed={i} />
            {!script.still && Array.isArray(raw.words) && raw.words.length ? <Captions words={raw.words} k={k} /> : null}
          </SceneLayer>
        </Sequence>
      ))}

      {cur ? <Header brand={script?.brand} category={script?.metadata?.category} timed={script.still ? [] : timed} frame={frame} k={cur.k} /> : null}
    </AbsoluteFill>
  );
};

/** Một lớp cảnh: nền màu + trang trí, loang ra từ giữa (hình tròn) khi vào, nội dung "đấm" nhẹ vào. */
const SceneLayer: React.FC<{ k: Scheme; reveal: boolean; seed: number; children: React.ReactNode }> = ({ k, reveal, seed, children }) => {
  const frame = useCurrentFrame();
  const r = reveal ? prog(frame, 0, TRANS) * 80 : 80;
  return (
    <AbsoluteFill style={{ backgroundColor: k.bg, clipPath: r < 80 ? `circle(${r}% at 50% 45%)` : undefined }}>
      <Deco k={k} seed={seed} />
      <AbsoluteFill style={{ scale: `${1.06 - 0.06 * prog(frame, 0, 12)}` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Trang trí nền tối giản: lưới chấm mờ một góc + vạch màu nhấn ở đáy vẽ dần theo cảnh. */
const Deco: React.FC<{ k: Scheme; seed: number }> = ({ k, seed }) => {
  const frame = useCurrentFrame();
  const flip = seed % 2 === 1;
  const dot = k.fg === INK ? "rgba(30,30,34,0.10)" : "rgba(255,252,245,0.10)";
  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <pattern id={`dots${seed}`} width="36" height="36" patternUnits="userSpaceOnUse">
            <circle cx="6" cy="6" r="4" fill={dot} />
          </pattern>
        </defs>
        <rect x={flip ? 560 : 0} y={1500} width={520} height={420} fill={`url(#dots${seed})`} />
      </svg>
      <div style={{ position: "absolute", left: PAD, bottom: 140, height: 10, width: (1080 - PAD * 2) * prog(frame, 4, 30), backgroundColor: k.alt }} />
    </AbsoluteFill>
  );
};

/** Huy hiệu minh hoạ: emoji to trong vòng tròn màu phẳng, viền mảnh — trực quan mà vẫn đứng đắn. */
const IconBadge: React.FC<{ emoji: string; k: Scheme; seed: number }> = ({ emoji, k, seed }) => {
  const frame = useCurrentFrame();
  const flip = seed % 2 === 1;
  return (
    <div
      style={{
        position: "absolute",
        top: 1540,
        left: flip ? undefined : PAD,
        right: flip ? PAD : undefined,
        width: 240,
        height: 240,
        borderRadius: "50%",
        backgroundColor: "#FFF1EB",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 140,
        lineHeight: 1,
        ...pop(frame, 10, 0, 14),
      }}
    >
      {emoji}
    </div>
  );
};

const Header: React.FC<{
  brand?: string;
  category?: string;
  timed: { from: number; dur: number }[];
  frame: number;
  k: Scheme;
}> = ({ brand, category, timed, frame, k }) => (
  <>
    {/* Thanh tiến trình chia theo cảnh */}
    <div style={{ position: "absolute", top: 34, left: PAD, right: PAD, display: "flex", gap: 8 }}>
      {timed.map(({ from, dur }, i) => (
        <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: k.fg === INK ? "rgba(15,23,42,0.15)" : "rgba(255,255,255,0.3)", overflow: "hidden" }}>
          <div style={{ height: "100%", backgroundColor: k.fg, width: `${Math.max(0, Math.min(1, (frame - from) / dur)) * 100}%` }} />
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", top: 84, left: PAD, right: PAD, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ ...sticker(WHITE, -4, 5), padding: 6, display: "flex", borderRadius: 16 }}>
          <Img src={staticFile("brand/logo-mark.png")} style={{ height: 52 }} />
        </div>
        <span style={{ fontFamily: DISPLAY, fontSize: 40, fontWeight: 800, color: k.fg }}>{(brand || "NEXO STUDIO").toUpperCase()}</span>
      </div>
      {category ? (
        <span style={{ ...sticker(k.accent, 3, 5), color: INK, fontSize: 28, fontWeight: 900, padding: "6px 18px", borderRadius: 12 }}>
          #{category.toUpperCase()}
        </span>
      ) : null}
    </div>
  </>
);

/** Gom từ thành cụm ngắn (≤3 từ, ngắt ở dấu câu) — phụ đề meme to, đọc một nhịp. */
export const chunkWords = (words: Word[], max = 3) => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= max || /[.,!?;:]$/.test(w.w)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
};

/** Phụ đề meme: chữ trắng viền đen dày; từ đang đọc phóng to + đổi màu nhấn. */
const Captions: React.FC<{ words: Word[]; k: Scheme }> = ({ words, k }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const chunks = chunkWords(words);
  let idx = 0;
  chunks.forEach((c, i) => {
    if (t >= c[0].s) idx = i;
  });
  const chunk = chunks[idx];
  const start = Math.round(chunk[0].s * fps);
  const hi = k.accent === k.bg ? WHITE : k.accent;

  return (
    <div
      style={{
        position: "absolute",
        left: PAD,
        right: PAD,
        top: 1350,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "4px 34px",
        fontFamily: DISPLAY,
        fontSize: 72,
        fontWeight: 800,
        lineHeight: 1.1,
        ...pop(frame, start, 0, 6),
      }}
    >
      {chunk.map((w, i) => {
        const on = t >= w.s && t < w.e + 0.05;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              color: on ? hi : k.fg,
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};
