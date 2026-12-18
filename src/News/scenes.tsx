import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import {
  BODY,
  CARD,
  DISPLAY,
  INK,
  PAL,
  PAD,
  Scheme,
  W,
  WHITE,
  bounce,
  decimalsOf,
  fit,
  pop,
  prog,
  rise,
  stagger,
  sticker,
  tone,
  viNum,
  wobble,
} from "./theme";

type S = Record<string, any>;
type SceneProps = { s: S; dur: number; k: Scheme };

const INNER = W - PAD * 2; // 952
const str = (v: unknown) => (v == null ? "" : String(v));
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const clean = (w: string) => w.toLowerCase().replace(/[.,;:!?"“”'’()«»…]/g, "");

/**
 * Đưa mọi kiểu cảnh (kể cả kiểu cũ đã bỏ) về 11 kiểu đang dựng.
 * Kịch bản cũ / AI viết lệch vẫn ra hình thay vì cảnh trống.
 */
export const normalize = (raw: S): S => {
  const s = raw || {};
  const t = clean(str(s.type));
  switch (t) {
    case "cover":
      return { ...s, type: "cover", highlights: [s.accent].filter(Boolean) };
    case "headline":
    case "kineticheadline":
      return {
        ...s,
        type: "headline",
        text: s.text || s.title || s.headline,
        highlights: arr(s.highlightWords).length ? s.highlightWords : [s.accent].filter(Boolean),
      };
    case "beforeafter": {
      const side = (x: S = {}, label: string, tn: string) => ({
        name: x.title,
        tag: label,
        tone: tn,
        points: [x.description, ...arr(x.points)].filter(Boolean),
      });
      return {
        ...s,
        type: "compare",
        left: side(s.before, s.labels?.before || "TRƯỚC", "red"),
        right: side(s.after, s.labels?.after || "SAU", "green"),
      };
    }
    case "timelineflow":
      return {
        ...s,
        type: "steps",
        items: arr(s.events).map((e) => ({ label: e.title, note: e.description, date: e.date })),
      };
    case "processdiagram":
      return { ...s, type: "steps", items: arr(s.nodes).map((n) => ({ label: n.label, note: n.sub })) };
    case "datastory":
      return { ...s, type: "bars", items: arr(s.data) };
    case "stamp":
      return {
        ...s,
        type: "bars",
        title: s.stampText,
        unit: s.subtitle,
        note: s.caption,
        items: arr(s.bars).map((b) => ({ label: b.name, value: b.value, note: b.note })),
      };
    case "rack":
    case "stream":
      return { ...s, type: "stat", value: s.total, label: s.caption || s.eyebrow };
    case "outro":
    case "endcard":
    case "brandendcard":
      // brandendcard: headline = thông điệp, cta = chữ trên nút
      return s.headline
        ? { ...s, type: "outro", cta: s.headline, button: s.cta || s.button }
        : { ...s, type: "outro" };
    case "stat":
    case "bars":
    case "compare":
    case "versus":
    case "steps":
    case "quote":
    case "grid":
    case "canvas":
    case "donut":
    case "line":
    case "ticker":
    case "kpis":
    case "checklist":
    case "newscard":
    case "photo":
    case "ask":
      return { ...s, type: t };
    case "image":
    case "picture":
      return { ...s, type: "photo" };
    case "pie":
    case "percent":
      return { ...s, type: "donut" };
    case "linechart":
    case "trend":
      return { ...s, type: "line" };
    case "stock":
      return { ...s, type: "ticker" };
    case "article":
    case "news":
      return { ...s, type: "newscard" };
    default:
      return {
        ...s,
        type: "headline",
        kicker: s.kicker || s.eyebrow,
        text: s.title || s.text || s.headline || s.caption || arr(s.cards)[0]?.title || "",
      };
  }
};

/** Emoji mặc định theo loại cảnh — AI có thể đặt "emoji" riêng. */
export const EMOJI: Record<string, string> = {
  cover: "📰",
  headline: "💡",
  stat: "📈",
  bars: "📊",
  versus: "⚖️",
  compare: "⚖️",
  steps: "🗂️",
  quote: "💬",
  grid: "🔍",
  canvas: "🧭",
  outro: "🔔",
  ask: "🗣️",
  donut: "🎯",
  line: "📈",
  ticker: "💹",
  kpis: "📌",
  checklist: "✅",
  newscard: "📰",
  photo: "📷",
};

// ─── Mảnh dùng chung ─────────────────────────────────────────────────────────

const Kicker: React.FC<{ text?: string; at?: number; bg?: string; fg?: string; rot?: number }> = ({
  text,
  at = 0,
  bg = INK,
  fg = WHITE,
  rot = -3,
}) => {
  const frame = useCurrentFrame();
  if (!text) return null;
  return (
    <div
      style={{
        alignSelf: "flex-start",
        ...sticker(bg, rot, 6),
        color: fg,
        fontFamily: BODY,
        fontSize: 32,
        fontWeight: 900,
        letterSpacing: 2,
        padding: "8px 22px",
        textTransform: "uppercase",
        marginBottom: 40,
        ...pop(frame, at, rot),
      }}
    >
      {text}
    </div>
  );
};

/** Tiêu đề lớn: từng từ nảy vào; từ khoá bọc trong sticker màu nhấn. */
const Title: React.FC<{
  text: string;
  size: number;
  k: Scheme;
  highlights?: string[];
  at?: number;
  align?: "left" | "center";
}> = ({ text, size, k, highlights = [], at = 3, align = "left" }) => {
  const frame = useCurrentFrame();
  const hot = new Set(highlights.flatMap((h) => str(h).split(/\s+/).map(clean)).filter(Boolean));
  const words = str(text).split(/\s+/).filter(Boolean);
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        gap: `${Math.round(size * 0.12)}px ${Math.round(size * 0.24)}px`,
        fontFamily: DISPLAY,
        fontSize: size,
        fontWeight: 800,
        lineHeight: 1.05,
      }}
    >
      {words.map((w, i) => {
        const on = hot.has(clean(w));
        const rot = on ? (i % 2 ? 3 : -3) : 0;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              color: on ? INK : k.fg,
              
              ...(on ? { ...sticker(k.accent, rot, 8), padding: `0 ${Math.round(size * 0.14)}px`, borderRadius: 16 } : {}),
              ...pop(frame, at + i * 2, rot, 10),
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

/** Chữ số kiểu sticker: trắng, viền đen dày, bóng cứng. */
const BigNum: React.FC<{ children: React.ReactNode; size: number; color?: string }> = ({ children, size, color = INK }) => (
  <span
    style={{
      fontFamily: DISPLAY,
      fontSize: size,
      fontWeight: 800,
      lineHeight: 0.95,
      color,
    }}
  >
    {children}
  </span>
);

const Heading: React.FC<{ text?: string; k: Scheme; at?: number }> = ({ text, k, at = 2 }) => {
  if (!text) return null;
  return (
    <div style={{ marginBottom: 44 }}>
      <Title text={str(text)} size={fit(str(text), 80, 56, 24)} k={k} at={at} />
    </div>
  );
};

const Note: React.FC<{ text?: string; at: number; rot?: number }> = ({ text, at, rot = 1.5 }) => {
  const frame = useCurrentFrame();
  if (!text) return null;
  return (
    <div
      style={{
        alignSelf: "flex-start",
        marginTop: 44,
        ...sticker(WHITE, rot, 8),
        color: INK,
        padding: "18px 26px",
        fontFamily: BODY,
        fontSize: 32,
        fontWeight: 800,
        lineHeight: 1.3,
        ...pop(frame, at, rot),
      }}
    >
      {text}
    </div>
  );
};

/** Ảnh minh hoạ (ảnh bìa bài báo, đã tải vào public/): khung bo góc, zoom chậm, nhãn nguồn ảnh. */
const Photo: React.FC<{ s: S; height: number; at?: number }> = ({ s, height, at = 6 }) => {
  const frame = useCurrentFrame();
  if (!s.photo) return null;
  return (
    <div style={{ position: "relative", height, borderRadius: 28, overflow: "hidden", backgroundColor: CARD, flexShrink: 0, ...pop(frame, at, 0, 14) }}>
      <Img src={staticFile(str(s.photo))} style={{ width: "100%", height: "100%", objectFit: "cover", scale: `${1 + 0.0008 * frame}` }} />
      {s.photoCredit ? (
        <div style={{ position: "absolute", right: 16, bottom: 16, backgroundColor: "rgba(9,9,11,0.72)", color: WHITE, borderRadius: 10, padding: "4px 14px", fontFamily: BODY, fontSize: 22, fontWeight: 700 }}>
          Ảnh: {s.photoCredit}
        </div>
      ) : null}
    </div>
  );
};

/** Số đếm lên từ 0. */
const useCount = (value: unknown, at: number, len: number) => {
  const frame = useCurrentFrame();
  return viNum((Number(value) || 0) * prog(frame, at, len), decimalsOf(value));
};

// ─── Các cảnh ────────────────────────────────────────────────────────────────

const Cover: React.FC<SceneProps> = ({ s, k }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {s.photo ? <div style={{ marginBottom: 44 }}><Photo s={s} height={440} at={0} /></div> : null}
      <Kicker text={s.kicker} />
      <Title text={str(s.title)} size={s.photo ? fit(str(s.title), 112, 80, 24) : fit(str(s.title), 150, 96, 20)} k={k} highlights={s.highlights} />
      {s.meta ? (
        <div
          style={{
            alignSelf: "flex-start",
            marginTop: 56,
            ...sticker(WHITE, 2, 6),
            padding: "10px 22px",
            fontFamily: BODY,
            fontSize: 28,
            fontWeight: 800,
            color: INK,
            ...pop(frame, 26, 2),
          }}
        >
          {s.meta}
        </div>
      ) : null}
    </>
  );
};

/** Cảnh hỏi người xem (code thêm, trước cảnh logo): câu hỏi to + ô bình luận đang gõ. */
const Ask: React.FC<SceneProps> = ({ s, k }) => {
  const frame = useCurrentFrame();
  const q = str(s.question || s.text);
  return (
    <>
      <Kicker text={s.kicker || "BẠN NGHĨ SAO?"} bg={k.accent} fg={INK} />
      <Title text={q} size={fit(q, 104, 72, 26)} k={k} highlights={s.highlights} />
      <div
        style={{
          marginTop: 64,
          ...sticker(WHITE),
          display: "flex",
          alignItems: "center",
          gap: 24,
          padding: "26px 32px",
          ...pop(frame, 18, 0, 14),
        }}
      >
        <div style={{ width: 72, height: 72, borderRadius: "50%", backgroundColor: k.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40 }}>💬</div>
        <div style={{ flex: 1, fontFamily: BODY, fontSize: 36, fontWeight: 800, color: "#71717A" }}>{str(s.prompt) || "Bình luận ý kiến của bạn"}</div>
        <div style={{ display: "flex", gap: 10 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ width: 16, height: 16, borderRadius: "50%", backgroundColor: INK, opacity: 0.25 + 0.75 * Math.max(0, Math.sin((frame - i * 5) / 5)) }} />
          ))}
        </div>
      </div>
    </>
  );
};

const Headline: React.FC<SceneProps> = ({ s, k }) => (
  <>
    <Kicker text={s.kicker} bg={k.accent} fg={INK} />
    <Title text={str(s.text)} size={s.photo ? fit(str(s.text), 96, 72, 28) : fit(str(s.text), 128, 84, 24)} k={k} highlights={s.highlights} />
    {s.photo ? <div style={{ marginTop: 48 }}><Photo s={s} height={460} at={14} /></div> : null}
  </>
);

const Stat: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const num = useCount(s.value, 4, Math.min(36, dur * 0.35));
  return (
    <>
      <Kicker text={s.eyebrow || s.kicker} />
      <div style={{ ...pop(frame, 2, -3, 14), alignSelf: "flex-start" }}>
        <BigNum size={fit(num, 380, 200, 4)} color={k.fg}>
          {num}
        </BigNum>
      </div>
      {s.unit ? (
        <div
          style={{
            alignSelf: "flex-start",
            marginTop: 20,
            ...sticker(k.accent, 3, 8),
            padding: "6px 28px",
            fontFamily: DISPLAY,
            fontSize: 72,
            fontWeight: 800,
            color: INK,
            ...pop(frame, 12, 3),
          }}
        >
          {s.unit}
        </div>
      ) : null}
      <div
        style={{
          marginTop: 40,
          ...sticker(WHITE, -1, 10),
          padding: "24px 30px",
          fontFamily: BODY,
          fontSize: fit(str(s.label), 46, 34, 40),
          fontWeight: 900,
          lineHeight: 1.25,
          color: INK,
          ...pop(frame, 18, -1),
        }}
      >
        {s.label}
      </div>
      {s.delta ? (
        <div
          style={{
            alignSelf: "flex-end",
            marginTop: 28,
            ...sticker(tone(s.deltaTone, PAL.orange), 3, 8),
            color: INK,
            fontFamily: BODY,
            fontSize: 32,
            fontWeight: 900,
            padding: "12px 22px",
            ...pop(frame, 30, 3),
          }}
        >
          {s.delta}
        </div>
      ) : null}
      {s.note ? (
        <div style={{ marginTop: 24, fontFamily: BODY, fontSize: 26, fontWeight: 800, color: k.fg, opacity: prog(frame, 40, 10) }}>
          {s.note}
        </div>
      ) : null}
    </>
  );
};

const Bars: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const items = arr(s.items).slice(0, 5);
  const max = Math.max(1, ...items.map((it) => Number(it.value) || 0));
  return (
    <>
      <Heading text={s.title} k={k} />
      {s.unit ? <Kicker text={s.unit} at={6} rot={2} /> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
        {items.map((it, i) => {
          const at = stagger(i, items.length, dur, 10);
          const p = prog(frame, at, 18);
          const v = Number(it.value) || 0;
          const col = it.highlight ? k.accent : k.alt;
          return (
            <div key={i} style={rise(prog(frame, at, 10), 40)}>
              <div style={{ fontFamily: BODY, fontSize: 36, fontWeight: 900, color: k.fg, marginBottom: 12 }}>{it.label}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div style={{ flex: 1, height: 70, ...sticker(WHITE, 0, 8), borderRadius: 18, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(v / max) * 100 * p}%`, backgroundColor: col, borderRadius: 28 }} />
                </div>
                <div
                  style={{
                    minWidth: 150,
                    textAlign: "center",
                    ...sticker(it.highlight ? k.accent : INK, i % 2 ? 3 : -3, 6),
                    color: it.highlight ? INK : WHITE,
                    fontFamily: DISPLAY,
                    fontSize: 52,
                    fontWeight: 800,
                    padding: "2px 16px",
                    ...pop(frame, at + 14, i % 2 ? 3 : -3),
                  }}
                >
                  {viNum(v * p, decimalsOf(it.value))}
                  {it.suffix || ""}
                </div>
              </div>
              {it.note ? <div style={{ marginTop: 10, fontFamily: BODY, fontSize: 26, fontWeight: 800, color: k.fg }}>👆 {it.note}</div> : null}
            </div>
          );
        })}
      </div>
      <Note text={s.note} at={Math.round(dur * 0.6)} />
    </>
  );
};

/** Ngôi sao nổ phẳng (SVG) — dùng cho "VS" và trang trí. */
export const Burst: React.FC<{ size: number; color: string; points?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({
  size,
  color,
  points = 12,
  children,
  style,
}) => {
  const pts = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? 0.72 : 1;
    const a = (i / (points * 2)) * Math.PI * 2;
    return `${50 + Math.cos(a) * 46 * r},${50 + Math.sin(a) * 46 * r}`;
  }).join(" ");
  return (
    <div style={{ position: "relative", width: size, height: size, ...style }}>
      <svg viewBox="0 0 100 100" width={size} height={size} style={{ position: "absolute", inset: 0 }}>
        <polygon points={pts} fill={color} stroke="none" strokeWidth={0} strokeLinejoin="round" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
    </div>
  );
};

const Versus: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const card = (x: S = {}, bg: string, rot: number, at: number) => (
    <div style={{ ...sticker(bg, rot, 12), padding: "24px 36px", ...pop(frame, at, rot, 14) }}>
      <div style={{ fontFamily: BODY, fontSize: 38, fontWeight: 900, color: INK }}>{x.name}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 18, flexWrap: "wrap" }}>
        <BigNum size={170} color={INK}>{viNum((Number(x.value) || 0) * prog(frame, at, 26), decimalsOf(x.value))}</BigNum>
        <span style={{ fontFamily: BODY, fontSize: 32, fontWeight: 900, color: INK }}>{x.unit}</span>
      </div>
    </div>
  );
  return (
    <>
      <Heading text={s.title} k={k} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 56 }}>
        {card(s.a, WHITE, -2, 6)}
        {card(s.b, k.accent, 2, 18)}
        <Burst
          size={190}
          color={INK}
          style={{
            position: "absolute",
            right: 40,
            top: "50%",
            marginTop: -95,
            scale: `${bounce(frame, 12, 12)}`,
            rotate: `${(1 - prog(frame, 12, 16)) * -180 + wobble(frame, 1, 4)}deg`,
          }}
        >
          <span style={{ fontFamily: DISPLAY, fontSize: 64, fontWeight: 800, color: WHITE }}>VS</span>
        </Burst>
      </div>
      <Note text={s.note} at={Math.round(dur * 0.45)} rot={-1.5} />
    </>
  );
};

const Compare: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const card = (x: S = {}, fallbackTone: string, i: number) => {
    const col = tone(x.tone, fallbackTone);
    const rot = i ? 1.5 : -1.5;
    const at = stagger(i, 2, dur, 6);
    return (
      <div style={{ ...sticker(WHITE, rot, 12), padding: "26px 32px", ...pop(frame, at, rot, 14) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 14 }}>
          <span style={{ fontFamily: DISPLAY, fontSize: 70, fontWeight: 800, color: INK, lineHeight: 1 }}>{x.name}</span>
          {x.tag ? (
            <span style={{ ...sticker(col, i ? -3 : 3, 4), fontFamily: BODY, color: INK, fontSize: 24, fontWeight: 900, padding: "4px 14px", borderRadius: 10 }}>
              {x.tag}
            </span>
          ) : null}
        </div>
        {arr(x.points)
          .slice(0, 3)
          .map((pt, j) => (
            <div
              key={j}
              style={{ display: "flex", gap: 14, fontFamily: BODY, fontSize: 38, fontWeight: 800, color: INK, lineHeight: 1.3, marginTop: 10, ...rise(prog(frame, at + 8 + j * 5, 10), 16) }}
            >
              <span style={{ flexShrink: 0, width: 20, height: 20, marginTop: 10, borderRadius: 6, backgroundColor: col }} />
              <span>{pt}</span>
            </div>
          ))}
      </div>
    );
  };
  return (
    <>
      <Heading text={s.title} k={k} />
      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        {card(s.left, "pink", 0)}
        {card(s.right, "lime", 1)}
      </div>
    </>
  );
};

const Steps: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const items = arr(s.items).slice(0, 5);
  return (
    <>
      <Heading text={s.title} k={k} />
      <div style={{ display: "flex", flexDirection: "column", gap: 30, paddingLeft: 34 }}>
        {items.map((it, i) => {
          const at = stagger(i, items.length, dur, 6);
          const rot = i % 2 ? 1.2 : -1.2;
          return (
            <div key={i} style={{ position: "relative", ...sticker(WHITE, rot, 10), padding: "20px 28px 20px 70px", ...pop(frame, at, rot, 12) }}>
              <div
                style={{
                  position: "absolute",
                  left: -40,
                  top: "50%",
                  marginTop: -42,
                  width: 84,
                  height: 84,
                  borderRadius: "50%",
                  backgroundColor: i === items.length - 1 ? k.accent : k.alt,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: DISPLAY,
                  fontSize: 44,
                  fontWeight: 800,
                  color: INK,
                }}
              >
                {i + 1}
              </div>
              {it.date ? <div style={{ fontFamily: BODY, fontSize: 26, fontWeight: 900, color: PAL.pink }}>{it.date}</div> : null}
              <div style={{ fontFamily: BODY, fontSize: 46, fontWeight: 900, color: INK, lineHeight: 1.2 }}>{it.label}</div>
              {it.note ? <div style={{ marginTop: 4, fontFamily: BODY, fontSize: 32, fontWeight: 600, color: "#444", lineHeight: 1.3 }}>{it.note}</div> : null}
            </div>
          );
        })}
      </div>
    </>
  );
};

/** Ảnh lớn + chú thích. Không có ảnh (tải lỗi) thì thành câu chốt chữ to. */
const PhotoScene: React.FC<SceneProps> = ({ s, dur, k }) =>
  s.photo ? (
    <>
      <Photo s={s} height={680} at={0} />
      <div style={{ marginTop: 40, display: "flex", flexDirection: "column" }}>
        <Kicker text={s.kicker} bg={k.accent} fg={INK} at={10} />
        <Title text={str(s.caption)} size={fit(str(s.caption), 72, 54, 30)} k={k} highlights={arr(s.highlightWords)} at={12} />
      </div>
    </>
  ) : (
    <Headline s={{ ...s, text: s.caption, highlights: s.highlightWords }} dur={dur} k={k} />
  );

const Quote: React.FC<SceneProps> = ({ s, k }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {s.photo ? <div style={{ marginBottom: 40 }}><Photo s={s} height={400} at={0} /></div> : null}
      <div style={{ position: "relative", ...sticker(WHITE, -2, 14), padding: "44px 44px 52px", ...pop(frame, 0, -2, 14) }}>
        <div style={{ fontFamily: DISPLAY, fontSize: 160, fontWeight: 800, lineHeight: 0.6, color: k.accent === PAL.yellow ? PAL.pink : k.accent }}>
          “
        </div>
        <div style={{ marginTop: 10 }}>
          <Title text={str(s.text)} size={fit(str(s.text), 76, 50, 40)} k={{ ...k, fg: INK }} at={6} />
        </div>
        {/* đuôi bong bóng thoại */}
        <div
          style={{
            position: "absolute",
            left: 90,
            bottom: -44,
            width: 70,
            height: 70,
            backgroundColor: WHITE,
            rotate: "45deg",
          }}
        />
      </div>
      <div style={{ alignSelf: "flex-start", marginTop: 76, marginLeft: 40, ...sticker(INK, 3, 0), color: WHITE, padding: "10px 24px", fontFamily: BODY, fontSize: 34, fontWeight: 900, ...pop(frame, 24, 3) }}>
        — {s.author}
        {s.source ? <span style={{ fontWeight: 600, opacity: 0.7 }}> · {s.source}</span> : null}
      </div>
    </>
  );
};

const Grid: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const total = Math.max(1, Number(s.total) || 100);
  const active = Math.max(0, Math.min(total, Number(s.active) || 0));
  const cells = Math.min(total, 1000);
  const lit = Math.max(active > 0 ? 1 : 0, Math.round((active / total) * cells));
  const cols = Math.max(4, Math.min(40, Number(s.cols) || Math.ceil(Math.sqrt(cells * 0.75))));
  const rows = Math.ceil(cells / cols);
  const gap = cols > 24 ? 4 : 6;
  const box = INNER - 60;
  const cell = Math.min((box - gap * (cols - 1)) / cols, (330 - gap * (rows - 1)) / rows);
  const on = Math.round(lit * prog(frame, 14, Math.round(dur * 0.45)));
  const litCol = k.accent === PAL.yellow ? PAL.pink : k.accent;
  const pct = (active / total) * 100;
  return (
    <>
      <Kicker text={s.eyebrow} />
      <Heading text={s.headline} k={k} at={4} />
      <div style={{ ...sticker(WHITE, -1, 12), padding: 24, alignSelf: "flex-start", ...pop(frame, 8, -1, 14) }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap, width: cols * cell + gap * (cols - 1) }}>
          {Array.from({ length: cells }, (_, i) => (
            <div key={i} style={{ width: cell, height: cell, borderRadius: cell > 14 ? 4 : 2, backgroundColor: i < on ? litCol : "#E4E4E4" }} />
          ))}
        </div>
      </div>
      <div style={{ marginTop: 36, display: "flex", alignItems: "center", gap: 22, flexWrap: "wrap" }}>
        <BigNum size={150} color={k.fg}>
          {useCount(active, 14, Math.round(dur * 0.45))}
        </BigNum>
        <span style={{ ...sticker(INK, 2, 0), color: WHITE, fontFamily: BODY, fontSize: 34, fontWeight: 900, padding: "8px 18px" }}>
          / {viNum(total)} {s.totalUnit || ""}
        </span>
      </div>
      {s.percentLabel ? (
        <div style={{ marginTop: 16, fontFamily: BODY, fontSize: 34, fontWeight: 900, color: k.fg }}>
          = {viNum(pct, pct < 10 ? 1 : 0)}% {s.percentLabel}
        </div>
      ) : null}
      <Note text={s.caption} at={Math.round(dur * 0.6)} />
    </>
  );
};

/** Canvas: AI tự đặt hình trên khung 900 × 1200. */
/**
 * Khung bao các phần tử canvas -> viewBox ôm sát hình đã vẽ. AI hay vẽ ít, dồn một góc
 * khung 900x1200, phần còn lại trắng trơn; ôm sát + phóng to (tối đa 1,5x) thì lấp đầy.
 */
export const canvasBox = (els: S[], maxZoom = 1.5) => {
  const xs: number[] = [];
  const ys: number[] = [];
  const add = (x: unknown, y: unknown) => {
    if (Number.isFinite(Number(x)) && Number.isFinite(Number(y))) xs.push(Number(x)), ys.push(Number(y));
  };
  for (const e of els) {
    const n = (v: unknown, d = 0) => Number(v ?? d) || 0;
    if (e.kind === "text") {
      const w = n(e.w, 900);
      const size = Math.max(32, n(e.size, 40));
      const lines = Math.max(1, Math.ceil((str(e.text).length * size * 0.55) / Math.max(1, w)));
      add(e.x, e.y), add(n(e.x) + w, n(e.y) + lines * size * n(e.lineHeight, 1.2));
    } else if (e.kind === "rect") add(e.x, e.y), add(n(e.x) + n(e.w), n(e.y) + n(e.h));
    else if (e.kind === "circle") add(n(e.x) - n(e.r), n(e.y) - n(e.r)), add(n(e.x) + n(e.r), n(e.y) + n(e.r));
    else if (e.kind === "line") add(e.x1, e.y1), add(e.x2, e.y2);
    else if (e.kind === "polygon") arr(e.points).forEach((p) => add(arr(p)[0], arr(p)[1]));
    else if (e.kind === "path") {
      const nums = str(e.d).match(/-?\d+(\.\d+)?/g) || [];
      for (let i = 0; i + 1 < nums.length; i += 2) add(nums[i], nums[i + 1]);
    }
  }
  if (!xs.length) return { x: 0, y: 0, w: 900, h: 1200 };
  const pad = 30;
  let x = Math.max(0, Math.min(...xs) - pad);
  let y = Math.max(0, Math.min(...ys) - pad);
  let w = Math.min(900, Math.max(...xs) + pad) - x;
  let h = Math.min(1200, Math.max(...ys) + pad) - y;
  // Không phóng quá maxZoom so với khung gốc: nới hộp quanh tâm nếu hình quá nhỏ.
  const minW = 900 / maxZoom;
  if (w < minW) (x -= (minW - w) / 2), (w = minW);
  if (h < 160) (y -= (160 - h) / 2), (h = 160);
  return { x, y, w, h };
};

const Canvas: React.FC<SceneProps> = ({ s, k }) => {
  const frame = useCurrentFrame();
  const els = arr(s.elements).slice(0, 30);
  const box = canvasBox(els);
  // Vùng nội dung ~952 x 1080: lấp chiều ngang, trừ khi hình quá cao thì lấp chiều dọc.
  const scale = Math.min(INNER / box.w, 1060 / box.h);
  const draw = (e: S) => {
    const p = prog(frame, Number(e.delay) || 0, 16);
    const b = bounce(frame, Number(e.delay) || 0, 14);
    const op = Number(e.opacity ?? 1);
    const dash = e.animate === "draw" ? { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p } : { opacity: p * op };
    switch (e.kind) {
      case "text":
        return (
          <foreignObject x={e.x} y={e.y} width={e.w || 900} height={Math.max(200, (e.size || 40) * 6)}>
            <div
              style={{
                fontFamily: BODY,
                fontSize: Math.max(32, e.size || 40),
                fontWeight: e.weight || 900,
                color: e.color || k.fg,
                textAlign: e.align || "left",
                lineHeight: e.lineHeight || 1.2,
                ...rise(p * op, 24),
              }}
            >
              {e.text}
            </div>
          </foreignObject>
        );
      case "rect":
        return (
          <rect
            x={e.x}
            y={e.y}
            width={e.w}
            height={e.h}
            rx={e.radius ?? 16}
            fill={e.fill || CARD}
            stroke={e.stroke || "none"}
            strokeWidth={e.strokeWidth ?? 5}
            style={{ transformBox: "fill-box", transformOrigin: "center", scale: `${Math.max(0, b)}` }}
            opacity={op}
          />
        );
      case "circle":
        return (
          <circle
            cx={e.x}
            cy={e.y}
            r={e.r || 0}
            fill={e.fill || "none"}
            stroke={e.stroke || "none"}
            strokeWidth={e.strokeWidth ?? 5}
            style={{ transformBox: "fill-box", transformOrigin: "center", scale: `${Math.max(0, e.animate === "grow" ? b : 1)}` }}
            opacity={e.animate === "grow" ? op : op * p}
          />
        );
      case "line":
        return <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={e.color || INK} strokeWidth={Math.max(4, e.width || 6)} strokeLinecap="round" {...dash} />;
      case "polygon":
        return (
          <polygon
            points={arr(e.points).map((pt) => arr(pt).join(",")).join(" ")}
            fill={e.fill || "none"}
            fillOpacity={e.animate === "draw" ? p : 1}
            stroke={e.stroke || INK}
            strokeWidth={e.strokeWidth ?? 5}
            strokeLinejoin="round"
            {...dash}
          />
        );
      case "path":
        return <path d={e.d} fill={e.fill || "none"} stroke={e.stroke || INK} strokeWidth={Math.max(4, e.strokeWidth || 6)} strokeLinecap="round" {...dash} />;
      default:
        return null;
    }
  };
  return (
    <svg width={box.w * scale} height={box.h * scale} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} style={{ alignSelf: "center", overflow: "visible" }}>
      {els.map((e, i) => (
        <React.Fragment key={i}>{draw(e)}</React.Fragment>
      ))}
    </svg>
  );
};

const Outro: React.FC<SceneProps> = ({ s, k }) => {
  const frame = useCurrentFrame();
  const cta = str(s.cta) || "Theo dõi Nexo Studio";
  const pulse = 1 + Math.max(0, Math.sin((frame - 30) / 5)) * 0.06 * prog(frame, 30, 6);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      <div style={{ ...sticker(WHITE, -3 + wobble(frame, 0, 2), 14), padding: "34px 46px", marginBottom: 64, ...pop(frame, 0, -3, 16) }}>
        <Img src={staticFile("brand/logo-full.png")} style={{ width: 480, display: "block" }} />
      </div>
      <Title text={cta} size={fit(cta, 96, 64, 22)} k={k} align="center" at={8} />
      {s.sub ? <div style={{ marginTop: 26, fontFamily: BODY, fontSize: 36, fontWeight: 800, color: k.fg, ...rise(prog(frame, 18, 12), 20) }}>{s.sub}</div> : null}
      <div style={{ marginTop: 56, ...pop(frame, 24, 2, 14) }}>
        <div
          style={{
            ...sticker(k.accent, 2, 12),
            color: INK,
            fontFamily: DISPLAY,
            fontSize: 56,
            fontWeight: 800,
            padding: "14px 48px",
            scale: `${pulse}`,
          }}
        >
          {s.button || "BẤM THEO DÕI"} 🔔
        </div>
      </div>
      {s.contact ? <div style={{ marginTop: 34, fontFamily: BODY, fontSize: 30, fontWeight: 800, color: k.fg }}>{s.contact}</div> : null}
    </div>
  );
};

// ─── Cảnh bổ sung: donut, line, ticker, kpis, checklist, newscard ────────────

const GREY = "#71717A";
const signTone = (n: number) => (n < 0 ? PAL.red : PAL.green);

/** Vòng tròn phần trăm, vẽ dần. */
const Donut: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const v = Math.max(0, Math.min(100, Number(s.value) || 0));
  const p = prog(frame, 8, Math.min(40, dur * 0.4));
  return (
    <>
      <Heading text={s.title} k={k} />
      <div style={{ position: "relative", width: 520, height: 520, alignSelf: "center", ...pop(frame, 2, 0, 14) }}>
        <svg width={520} height={520} viewBox="0 0 520 520" style={{ rotate: "-90deg" }}>
          <circle cx={260} cy={260} r={210} fill="none" stroke={CARD} strokeWidth={64} />
          <circle cx={260} cy={260} r={210} fill="none" stroke={k.accent} strokeWidth={64} strokeLinecap="round" pathLength={100} strokeDasharray={`${v * p} 100`} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <BigNum size={150}>
            {viNum(v * p, decimalsOf(s.value))}
            <span style={{ fontSize: 80 }}>%</span>
          </BigNum>
          {s.centerSub ? <div style={{ fontFamily: BODY, fontSize: 30, fontWeight: 800, color: GREY }}>{s.centerSub}</div> : null}
        </div>
      </div>
      {s.label ? (
        <div style={{ marginTop: 40, textAlign: "center", fontFamily: BODY, fontSize: fit(str(s.label), 44, 32, 40), fontWeight: 900, color: k.fg, ...rise(prog(frame, 20, 12), 20) }}>
          {s.label}
        </div>
      ) : null}
      <Note text={s.note} at={Math.round(dur * 0.55)} />
    </>
  );
};

/** Biểu đồ đường: đường vẽ dần, điểm cuối nhấn cam kèm giá trị. */
const Line: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const pts = arr(s.points).slice(0, 8);
  if (pts.length < 2) return <Headline s={{ text: s.title }} dur={dur} k={k} />;
  const Wd = INNER, H = 520, padY = 70;
  const vals = pts.map((p) => Number(p.value) || 0);
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const xy = vals.map((v, i) => [(i / (vals.length - 1)) * (Wd - 60) + 30, H - padY - ((v - lo) / span) * (H - padY * 2)]);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const p = prog(frame, 8, Math.min(45, dur * 0.45));
  const last = xy[xy.length - 1];
  return (
    <>
      <Heading text={s.title} k={k} />
      {s.unit ? <Kicker text={s.unit} at={4} /> : null}
      <div style={{ ...sticker(WHITE), padding: "24px 0", ...pop(frame, 4, 0, 12) }}>
        <svg width={Wd} height={H} viewBox={`0 0 ${Wd} ${H}`} style={{ overflow: "visible" }}>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1={30} x2={Wd - 30} y1={padY + f * (H - padY * 2)} y2={padY + f * (H - padY * 2)} stroke="#E4E4E7" strokeWidth={2} />
          ))}
          <path d={d} fill="none" stroke={k.fg} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
          {xy.map(([x, y], i) => {
            const on = (i / (xy.length - 1)) <= p + 0.001;
            const isLast = i === xy.length - 1;
            return (
              <g key={i} opacity={on ? 1 : 0}>
                <circle cx={x} cy={y} r={isLast ? 18 : 10} fill={isLast ? k.accent : k.fg} />
                <text x={x} y={H - 10} textAnchor="middle" fontFamily={BODY} fontSize={26} fontWeight={800} fill={GREY}>
                  {pts[i].label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div
        style={{
          alignSelf: last[0] > Wd / 2 ? "flex-end" : "flex-start",
          marginTop: 24,
          ...sticker(k.accent),
          borderRadius: 16,
          padding: "8px 24px",
          fontFamily: DISPLAY,
          fontSize: 56,
          fontWeight: 800,
          color: INK,
          ...pop(frame, Math.round(8 + Math.min(45, dur * 0.45)), 0, 10),
        }}
      >
        {viNum(vals[vals.length - 1], decimalsOf(pts[pts.length - 1].value))}
        {s.suffix || ""}
      </div>
      <Note text={s.note} at={Math.round(dur * 0.6)} />
    </>
  );
};

/** Thẻ cổ phiếu / giá: mã, giá đếm lên, % thay đổi có mũi tên, sparkline. */
const Ticker: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const ch = Number(s.change) || 0;
  const col = signTone(ch);
  const series = arr(s.series).map(Number).filter((n) => !isNaN(n));
  const price = useCount(s.price, 6, Math.min(30, dur * 0.3));
  const sp = (() => {
    if (series.length < 2) return "";
    const lo = Math.min(...series), hi = Math.max(...series), span = hi - lo || 1;
    return series.map((v, i) => `${i ? "L" : "M"}${(i / (series.length - 1)) * 820},${180 - ((v - lo) / span) * 160}`).join(" ");
  })();
  return (
    <>
      <Kicker text={s.kicker} />
      <div style={{ ...sticker(WHITE), padding: "40px 44px", ...pop(frame, 2, 0, 14) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <span style={{ ...sticker(INK), borderRadius: 14, color: WHITE, fontFamily: DISPLAY, fontSize: 40, fontWeight: 800, padding: "6px 18px" }}>{s.symbol}</span>
          <span style={{ fontFamily: BODY, fontSize: 40, fontWeight: 900, color: INK }}>{s.name}</span>
        </div>
        <div style={{ marginTop: 26, display: "flex", alignItems: "baseline", gap: 16, flexWrap: "wrap" }}>
          <BigNum size={fit(price, 170, 110, 6)}>{price}</BigNum>
          <span style={{ fontFamily: BODY, fontSize: 40, fontWeight: 800, color: GREY }}>{s.currency}</span>
        </div>
        <div
          style={{
            display: "inline-flex",
            marginTop: 18,
            gap: 10,
            alignItems: "center",
            backgroundColor: col,
            color: WHITE,
            borderRadius: 14,
            padding: "8px 20px",
            fontFamily: BODY,
            fontSize: 40,
            fontWeight: 900,
            ...pop(frame, 20, 0, 10),
          }}
        >
          {ch < 0 ? "▼" : "▲"} {ch > 0 ? "+" : ""}
          {viNum(ch, decimalsOf(s.change) || 1)}%{s.period ? <span style={{ fontWeight: 600, fontSize: 30 }}>· {s.period}</span> : null}
        </div>
        {sp ? (
          <svg width={820} height={190} viewBox="0 0 820 190" style={{ marginTop: 30, overflow: "visible" }}>
            <path d={sp} fill="none" stroke={col} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog(frame, 14, 30)} />
          </svg>
        ) : null}
      </div>
      <Note text={s.note} at={Math.round(dur * 0.55)} />
    </>
  );
};

/** Lưới 2x2 ô chỉ số, mỗi ô một emoji + số + nhãn. */
const Kpis: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const items = arr(s.items).slice(0, 4);
  return (
    <>
      <Heading text={s.title} k={k} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        {items.map((it, i) => {
          const at = stagger(i, items.length, dur, 6);
          const hot = !!it.highlight;
          return (
            <div key={i} style={{ ...sticker(hot ? k.accent : WHITE), padding: "28px 28px 30px", minHeight: 280, display: "flex", flexDirection: "column", ...pop(frame, at, 0, 12) }}>
              <div style={{ fontSize: 64, lineHeight: 1 }}>{it.emoji || "📌"}</div>
              <div style={{ marginTop: "auto", fontFamily: DISPLAY, fontSize: fit(`${it.value}${it.unit || ""}`, 92, 56, 6), fontWeight: 800, color: INK, lineHeight: 1 }}>
                {it.value}
                <span style={{ fontSize: 40 }}>{it.unit || ""}</span>
              </div>
              <div style={{ marginTop: 10, fontFamily: BODY, fontSize: 28, fontWeight: 800, color: hot ? INK : GREY, lineHeight: 1.25 }}>{it.label}</div>
            </div>
          );
        })}
      </div>
      <Note text={s.note} at={Math.round(dur * 0.6)} />
    </>
  );
};

/** Danh sách tick: từng ý hiện ra kèm dấu ✓ (hoặc ✕ khi ok:false). */
const Checklist: React.FC<SceneProps> = ({ s, dur, k }) => {
  const frame = useCurrentFrame();
  const items = arr(s.items).slice(0, 5).map((x) => (typeof x === "string" ? { text: x, ok: true } : x));
  return (
    <>
      <Kicker text={s.kicker} />
      <Heading text={s.title} k={k} />
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        {items.map((it, i) => {
          const at = stagger(i, items.length, dur, 8);
          const ok = it.ok !== false;
          const b = bounce(frame, at + 4, 10);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 26, ...sticker(WHITE), padding: "22px 28px", ...rise(prog(frame, at, 10), 30) }}>
              <div
                style={{
                  flexShrink: 0,
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  backgroundColor: ok ? k.accent : "#E4E4E7",
                  color: ok ? WHITE : GREY,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: BODY,
                  fontSize: 38,
                  fontWeight: 900,
                  scale: `${Math.max(0, b)}`,
                }}
              >
                {ok ? "✓" : "✕"}
              </div>
              <div style={{ fontFamily: BODY, fontSize: fit(str(it.text), 40, 30, 34), fontWeight: 800, color: ok ? INK : GREY, lineHeight: 1.25, textDecoration: ok ? "none" : "line-through" }}>
                {it.text}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};

/** Thẻ bài báo: nguồn + ngày, tiêu đề lớn có cụm nhấn, trích đoạn. */
const NewsCard: React.FC<SceneProps> = ({ s, k }) => {
  const frame = useCurrentFrame();
  const src = str(s.source) || "Nguồn";
  return (
    <>
      <div style={{ ...sticker(WHITE), padding: "40px 44px", ...pop(frame, 0, 0, 14) }}>
        {s.photo ? <div style={{ marginBottom: 30 }}><Photo s={s} height={360} at={4} /></div> : null}
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 30 }}>
          <div style={{ width: 72, height: 72, borderRadius: "50%", backgroundColor: INK, color: WHITE, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontSize: 38, fontWeight: 800 }}>
            {src.trim()[0]?.toUpperCase()}
          </div>
          <div>
            <div style={{ fontFamily: BODY, fontSize: 34, fontWeight: 900, color: INK }}>{src}</div>
            {s.date ? <div style={{ fontFamily: BODY, fontSize: 26, fontWeight: 600, color: GREY }}>{s.date}</div> : null}
          </div>
          {s.tag ? (
            <span style={{ marginLeft: "auto", backgroundColor: k.accent, color: WHITE, borderRadius: 12, padding: "6px 16px", fontFamily: BODY, fontSize: 24, fontWeight: 900 }}>{s.tag}</span>
          ) : null}
        </div>
        <Title text={str(s.headline)} size={fit(str(s.headline), 72, 50, 40)} k={{ ...k, fg: INK }} highlights={arr(s.highlightWords)} at={8} />
        {s.excerpt ? (
          <div style={{ marginTop: 28, fontFamily: BODY, fontSize: 32, fontWeight: 600, color: "#3F3F46", lineHeight: 1.4, ...rise(prog(frame, 24, 12), 20) }}>
            {s.excerpt}
          </div>
        ) : null}
      </div>
    </>
  );
};

const SCENES: Record<string, React.FC<SceneProps>> = {
  donut: Donut,
  line: Line,
  ticker: Ticker,
  kpis: Kpis,
  checklist: Checklist,
  newscard: NewsCard,
  photo: PhotoScene,
  cover: Cover,
  headline: Headline,
  stat: Stat,
  bars: Bars,
  versus: Versus,
  compare: Compare,
  steps: Steps,
  quote: Quote,
  grid: Grid,
  canvas: Canvas,
  ask: Ask,
  outro: Outro,
};

export const Scene: React.FC<{ s: S; dur: number; k: Scheme }> = ({ s, dur, k }) => {
  const Comp = SCENES[s.type] || Headline;
  return <Comp s={s} dur={dur} k={k} />;
};
