import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BODY, BRAND, DISPLAY, INK, PAD, SCHEMES, Scheme, WHITE, pop, prog, sticker, wobble } from "./theme";
import { EMOJI, Scene, normalize } from "./scenes";

type Word = { w: string; s: number; e: number };
export type NewsScene = { type: string; seconds?: number; audio?: string; words?: Word[]; emoji?: string; [k: string]: any };
/** still: render ảnh bìa — ẩn phụ đề và thanh tiến trình. motion: phong cách chuyển động (MOTIONS). */
export type NewsScript = { brand?: string; metadata?: { category?: string }; scenes: NewsScene[]; still?: boolean; motion?: string };

/**
 * PHONG CÁCH CHUYỂN ĐỘNG — mỗi video một bộ (biên tập chọn theo tính chất tin, không trùng video trước).
 * Khoá phải khớp MOTIONS trong scripts/prompts/freeform.mjs.
 */
type Motion = {
  trans: "circle" | "slide" | "wipe" | "zoom" | "split";
  enter: "punch" | "side" | "rise" | "zoomout" | "tilt";
  deco: "dots" | "grid" | "ring" | "stripes" | "frame";
  cap: "color" | "box" | "underline";
};
export const MOTIONS: Record<string, Motion> = {
  NHANH: { trans: "slide", enter: "side", deco: "grid", cap: "box" },
  MANH: { trans: "zoom", enter: "punch", deco: "ring", cap: "color" },
  DIEM_TINH: { trans: "wipe", enter: "rise", deco: "dots", cap: "underline" },
  CONG_NGHE: { trans: "split", enter: "zoomout", deco: "frame", cap: "box" },
  KE_CHUYEN: { trans: "circle", enter: "tilt", deco: "stripes", cap: "underline" },
};
const motionOf = (key?: string) => MOTIONS[String(key || "").toUpperCase()] || MOTIONS.MANH;

const TRANS = 12; // số frame chuyển cảnh (cảnh cũ nằm dưới trong lúc cảnh mới vào)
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
  const m = motionOf(script.motion);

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
          <SceneLayer k={k} reveal={i > 0} seed={i} m={m}>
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
            {!script.still && Array.isArray(raw.words) && raw.words.length ? <Captions words={raw.words} k={k} cap={m.cap} /> : null}
          </SceneLayer>
        </Sequence>
      ))}

      {cur ? <Header brand={script?.brand} category={script?.metadata?.category} timed={script.still ? [] : timed} frame={frame} k={cur.k} /> : null}
    </AbsoluteFill>
  );
};

/** Kiểu cảnh mới đè lên cảnh cũ (p: 0 → 1). Cảnh lẻ / chẵn đổi hướng để không lặp đều. */
const transStyle = (t: Motion["trans"], p: number, flip: boolean): React.CSSProperties => {
  if (p >= 1) return {};
  const q = (1 - p) * 100;
  switch (t) {
    case "slide":
      return { translate: `${flip ? -q : q}% 0px` };
    case "wipe":
      return { clipPath: flip ? `inset(0 0 ${q}% 0)` : `inset(${q}% 0 0 0)` };
    case "zoom":
      return { opacity: p, scale: `${1.25 - 0.25 * p}` };
    case "split":
      return { clipPath: flip ? `inset(${q / 2}% 0 ${q / 2}% 0)` : `inset(0 ${q / 2}% 0 ${q / 2}%)` };
    default:
      return { clipPath: `circle(${p * 80}% at 50% 45%)` };
  }
};

/** Nội dung cảnh vào khung (q: 0 → 1). */
const enterStyle = (e: Motion["enter"], q: number, flip: boolean): React.CSSProperties => {
  switch (e) {
    case "side":
      return { translate: `${(1 - q) * (flip ? -140 : 140)}px 0px` };
    case "rise":
      return { opacity: q, translate: `0px ${(1 - q) * 90}px` };
    case "zoomout":
      return { opacity: q, scale: `${0.88 + 0.12 * q}` };
    case "tilt":
      return { rotate: `${(1 - q) * (flip ? 4 : -4)}deg`, translate: `0px ${(1 - q) * 50}px` };
    default:
      return { scale: `${1.06 - 0.06 * q}` };
  }
};

/** Một lớp cảnh: nền + trang trí; vào bằng kiểu chuyển cảnh của phong cách, nội dung vào theo kiểu riêng. */
const SceneLayer: React.FC<{ k: Scheme; reveal: boolean; seed: number; m: Motion; children: React.ReactNode }> = ({ k, reveal, seed, m, children }) => {
  const frame = useCurrentFrame();
  const flip = seed % 2 === 1;
  return (
    <AbsoluteFill style={{ backgroundColor: k.bg, ...transStyle(m.trans, reveal ? prog(frame, 0, TRANS) : 1, flip) }}>
      <Deco k={k} seed={seed} kind={m.deco} />
      <AbsoluteFill style={enterStyle(m.enter, prog(frame, reveal ? 4 : 0, 16), flip)}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Trang trí nền tối giản theo phong cách + vạch màu nhấn ở đáy vẽ dần theo cảnh. */
const Deco: React.FC<{ k: Scheme; seed: number; kind: Motion["deco"] }> = ({ k, seed, kind }) => {
  const frame = useCurrentFrame();
  const flip = seed % 2 === 1;
  const ink = k.fg === INK ? "rgba(30,30,34,0.10)" : "rgba(255,252,245,0.10)";
  const x = flip ? 560 : 0;
  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <pattern id={`dots${seed}`} width="36" height="36" patternUnits="userSpaceOnUse">
            <circle cx="6" cy="6" r="4" fill={ink} />
          </pattern>
          <pattern id={`grid${seed}`} width="90" height="90" patternUnits="userSpaceOnUse">
            <path d="M90 0H0V90" fill="none" stroke={ink} strokeWidth="2" />
          </pattern>
          <pattern id={`stripes${seed}`} width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="14" height="40" fill={ink} />
          </pattern>
        </defs>
        {kind === "dots" && <rect x={x} y={1500} width={520} height={420} fill={`url(#dots${seed})`} />}
        {kind === "grid" && <rect width="1080" height="1920" fill={`url(#grid${seed})`} opacity={prog(frame, 0, 20)} />}
        {kind === "stripes" && <rect x={x} y={1560} width={520} height={360} fill={`url(#stripes${seed})`} />}
        {kind === "ring" && (
          <circle cx={flip ? 120 : 960} cy={1700} r={220 + 40 * prog(frame, 0, 40)} fill="none" stroke={k.accent} strokeOpacity={0.18} strokeWidth={36} />
        )}
        {kind === "frame" &&
          [
            [PAD, 200, 1, 1],
            [1080 - PAD, 200, -1, 1],
            [PAD, 1840, 1, -1],
            [1080 - PAD, 1840, -1, -1],
          ].map(([cx, cy, sx, sy], i) => {
            const L = 70 * prog(frame, 2 + i * 2, 14);
            return <path key={i} d={`M${cx} ${cy + sy * L}V${cy}H${cx + sx * L}`} fill="none" stroke={k.accent} strokeWidth={8} />;
          })}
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

/**
 * Gom từ thành cụm ngắn (≤3 từ) — phụ đề to, đọc một nhịp. Ngắt ở dấu câu hoặc chỗ giọng nghỉ > 0,12s
 * (edge-tts WordBoundary không kèm dấu câu, nên khoảng lặng là dấu hiệu ngắt câu thật).
 */
export const chunkWords = (words: Word[], max = 3) => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const [i, w] of words.entries()) {
    cur.push(w);
    const next = words[i + 1];
    if (cur.length >= max || /[.,!?;:]$/.test(w.w) || (next && next.s - w.e > 0.12)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
};

/** Phụ đề to theo cụm; từ đang đọc nổi lên theo kiểu của phong cách (đổi màu / khối nhấn / gạch chân). */
const Captions: React.FC<{ words: Word[]; k: Scheme; cap: Motion["cap"] }> = ({ words, k, cap }) => {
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
              color: on && cap === "color" ? hi : k.fg,
              ...(cap === "box" ? { padding: "0 14px", borderRadius: 14, backgroundColor: on ? hi : "transparent" } : {}),
              ...(cap === "underline" ? { boxShadow: on ? `inset 0 -18px 0 ${hi}` : "none" } : {}),
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};
