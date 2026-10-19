/**
 * PASTEL 2.5D KIT — bộ scene tự viết, KHÔNG phụ thuộc component tối sẵn có.
 * Tông pastel sáng (kem/coral/lavender/mint/baby/cream), card nhiều lớp tạo
 * chiều sâu 2.5D, chữ navy nhạt cho tương phản trên nền sáng.
 * Mọi animation co theo durationInFrames của Sequence — xong trước ~60% cảnh.
 */
import React, { useState } from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONT } from "./MotionVisuals";

// Logo thật của NEXO STUDIO (public/brand/ — Dương gửi 18/10/2026)
const LOGO_MARK = staticFile("brand/logo-mark.png");
const LOGO_FULL = staticFile("brand/logo-full.png");

// ─── Palette pastel ──────────────────────────────────────────────────────────
export const P2 = {
  bg: "#FFF6EC",
  card: "#FFFFFF",
  coral: "#FF9E93",
  coralDeep: "#F97066",
  lavender: "#BFAEEE",
  violet: "#8B7BD8",
  mint: "#8FDCBE",
  mintDeep: "#45BE97",
  sky: "#9CCDF6",
  skyDeep: "#5FA8E8",
  cream: "#F9DE8F",
  creamDeep: "#EFC054",
  ink: "#34325C",
  dim: "rgba(52,50,92,0.66)",
  faint: "rgba(52,50,92,0.38)",
};

const TONES: Record<string, [string, string]> = {
  coral: [P2.coral, P2.coralDeep],
  lavender: [P2.lavender, P2.violet],
  violet: [P2.lavender, P2.violet],
  mint: [P2.mint, P2.mintDeep],
  sky: [P2.sky, P2.skyDeep],
  cream: [P2.cream, P2.creamDeep],
};
const toneOf = (name: unknown): [string, string] =>
  TONES[String(name ?? "").toLowerCase()] || TONES.violet;

const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
const num = (v: unknown, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};

/** Card trắng nhiều lớp: lớp đổ phía sau + viền mảnh + bóng mềm = chiều sâu 2.5D. */
const Card: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  tone?: string;
}> = ({ children, style, tone }) => {
  const [a, b] = toneOf(tone);
  return (
    <div style={{ position: "relative", ...style }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 30,
          background: `linear-gradient(135deg, ${a}55, ${b}33)`,
          transform: "translate(12px, 14px)",
        }}
      />
      <div
        style={{
          position: "relative",
          background: P2.card,
          borderRadius: 30,
          border: "1px solid rgba(52,50,92,0.06)",
          boxShadow: "0 26px 60px rgba(120,100,160,0.16)",
          overflow: "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Nền kem: quầng pastel trôi + chấm bi mờ. */
export const PastelBackground: React.FC<{ tone?: string }> = ({ tone = "violet" }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = frame / 30;
  const cycle = Math.max(1, durationInFrames) / 30;
  const [a, b] = toneOf(tone);

  const drift = (speed: number, phase: number) => ({
    x: Math.sin((t / cycle) * speed + phase) * 90,
    y: Math.cos((t / cycle) * speed * 0.8 + phase) * 70,
  });

  const orb1 = drift(1, 0);
  const orb2 = drift(0.7, 2.1);
  const orb3 = drift(1.3, 4.2);

  return (
    <AbsoluteFill style={{ backgroundColor: P2.bg, fontFamily: FONT }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 30%, ${a}22, transparent 60%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `calc(18% + ${orb1.x}px)`,
          top: `calc(12% + ${orb1.y}px)`,
          width: 520,
          height: 520,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${a}44, transparent 70%)`,
          filter: "blur(6px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `calc(52% + ${orb2.x}px)`,
          top: `calc(58% + ${orb2.y}px)`,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${P2.mint}3a, transparent 70%)`,
          filter: "blur(6px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `calc(-12% + ${orb3.x}px)`,
          top: `calc(72% + ${orb3.y}px)`,
          width: 460,
          height: 460,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${P2.cream}55, transparent 70%)`,
          filter: "blur(6px)",
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(rgba(52,50,92,0.07) 2px, transparent 2px)`,
          backgroundSize: "56px 56px",
        }}
      />
    </AbsoluteFill>
  );
};

// ─── Icon set — vẽ tay bằng SVG, hai tông sáng/đậm cho cảm giác nổi ──────────
const IconPaths: Record<string, (a: string, b: string) => React.ReactNode> = {
  chip: (a, b) => (
    <>
      <rect x="30" y="30" width="60" height="60" rx="12" fill={a} stroke={b} strokeWidth="5" />
      <rect x="48" y="48" width="24" height="24" rx="6" fill={b} />
      {[0, 1, 2].map((i) => (
        <g key={i} stroke={b} strokeWidth="5" strokeLinecap="round">
          <line x1={42 + i * 18} y1="14" x2={42 + i * 18} y2="30" />
          <line x1={42 + i * 18} y1="90" x2={42 + i * 18} y2="106" />
          <line x1="14" y1={42 + i * 18} x2="30" y2={42 + i * 18} />
          <line x1="90" y1={42 + i * 18} x2="106" y2={42 + i * 18} />
        </g>
      ))}
    </>
  ),
  bolt: (a, b) => (
    <>
      <polygon points="58,10 28,58 48,58 42,98 76,44 54,44" fill={a} stroke={b} strokeWidth="5" strokeLinejoin="round" />
    </>
  ),
  chart: (a, b) => (
    <>
      <rect x="18" y="58" width="20" height="42" rx="6" fill={a} stroke={b} strokeWidth="5" />
      <rect x="50" y="36" width="20" height="64" rx="6" fill={a} stroke={b} strokeWidth="5" />
      <rect x="82" y="14" width="20" height="86" rx="6" fill={a} stroke={b} strokeWidth="5" />
    </>
  ),
  globe: (a, b) => (
    <>
      <circle cx="60" cy="60" r="44" fill={a} stroke={b} strokeWidth="5" />
      <ellipse cx="60" cy="60" rx="20" ry="44" fill="none" stroke={b} strokeWidth="5" />
      <line x1="16" y1="60" x2="104" y2="60" stroke={b} strokeWidth="5" />
    </>
  ),
  rocket: (a, b) => (
    <>
      <path d="M60 12 C82 30 88 56 78 84 L42 84 C32 56 38 30 60 12 Z" fill={a} stroke={b} strokeWidth="5" />
      <circle cx="60" cy="48" r="10" fill={b} />
      <path d="M42 78 L28 100 L46 94 Z" fill={b} />
      <path d="M78 78 L92 100 L74 94 Z" fill={b} />
    </>
  ),
  coin: (a, b) => (
    <>
      <ellipse cx="60" cy="34" rx="36" ry="14" fill={a} stroke={b} strokeWidth="5" />
      <path d="M24 34 V68 C24 75 40 82 60 82 C80 82 96 75 96 68 V34" fill={a} stroke={b} strokeWidth="5" />
      <path d="M24 52 C24 59 40 66 60 66 C80 66 96 59 96 52" fill="none" stroke={b} strokeWidth="5" />
    </>
  ),
  shield: (a, b) => (
    <>
      <path d="M60 12 L98 26 V58 C98 82 82 96 60 104 C38 96 22 82 22 58 V26 Z" fill={a} stroke={b} strokeWidth="5" />
      <path d="M42 58 L55 71 L80 44" fill="none" stroke={b} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  news: (a, b) => (
    <>
      <rect x="16" y="24" width="88" height="72" rx="10" fill={a} stroke={b} strokeWidth="5" />
      <line x1="32" y1="46" x2="76" y2="46" stroke={b} strokeWidth="5" strokeLinecap="round" />
      <line x1="32" y1="62" x2="88" y2="62" stroke={b} strokeWidth="5" strokeLinecap="round" />
      <line x1="32" y1="78" x2="70" y2="78" stroke={b} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  robot: (a, b) => (
    <>
      <line x1="60" y1="10" x2="60" y2="26" stroke={b} strokeWidth="5" strokeLinecap="round" />
      <circle cx="60" cy="10" r="6" fill={b} />
      <rect x="26" y="26" width="68" height="58" rx="14" fill={a} stroke={b} strokeWidth="5" />
      <circle cx="46" cy="52" r="7" fill={b} />
      <circle cx="74" cy="52" r="7" fill={b} />
      <rect x="40" y="90" width="40" height="14" rx="7" fill={b} />
    </>
  ),
  star: (a, b) => (
    <>
      <path d="M60 10 L72 46 L110 48 L80 70 L90 106 L60 85 L30 106 L40 70 L10 48 L48 46 Z" fill={a} stroke={b} strokeWidth="5" strokeLinejoin="round" />
    </>
  ),
  spark: (a, b) => (
    <>
      <path d="M60 8 C64 40 68 52 100 56 C68 60 64 72 60 104 C56 72 52 60 20 56 C52 52 56 40 60 8 Z" fill={a} stroke={b} strokeWidth="4" strokeLinejoin="round" />
    </>
  ),
};

const Icon: React.FC<{ name: string; size: number; tone: string }> = ({ name, size, tone }) => {
  const [a, b] = toneOf(tone);
  const draw = IconPaths[String(name || "").toLowerCase()] || IconPaths.spark;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120">
      {draw(a, b)}
    </svg>
  );
};

// ─── INTRO — tiêu đề chủ đề + icon/ảnh minh hoạ, mở đầu video ─────────────────
export const PastelIntro: React.FC<any> = ({
  kicker,
  title,
  accent,
  icon,
  image,
  tone = "violet",
  meta,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const [a, b] = toneOf(tone);
  const words = String(title || "").split(/\s+/).filter(Boolean);
  const acc = String(accent || "").toLowerCase();

  const chipIn = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, mass: 0.8 } });
  // Medallion nổi lên rồi lơ lửng nhẹ
  const medal = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 11, mass: 1 } });
  const float = Math.sin(frame / 22) * 8 * medal;
  // Nhịp chữ: cảnh ngắn thì bước từ co lại, xong trước 55% cảnh
  const step = Math.max(2, Math.min(5, (durationInFrames * 0.4) / Math.max(1, words.length)));
  const titleIn = (i: number) =>
    spring({ frame: Math.max(0, frame - (26 + i * step)), fps, config: { damping: 13, mass: 0.7 } });
  const sweep = interpolate(frame, [30 + words.length * step, 44 + words.length * step], [0, 1], CL);

  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(image) && !imgFailed;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "flex-start", padding: "0 76px" }}>
      {/* kicker */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          background: P2.card,
          borderRadius: 999,
          padding: "12px 26px",
          boxShadow: "0 14px 34px rgba(120,100,160,0.18)",
          opacity: chipIn,
          transform: `translateY(${interpolate(chipIn, [0, 1], [24, 0])}px)`,
        }}
      >
        <div style={{ width: 14, height: 14, borderRadius: "50%", background: `linear-gradient(135deg, ${a}, ${b})` }} />
        <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: 4, color: P2.ink }}>
          {String(kicker || "")}
        </span>
      </div>

      {/* medallion icon / ảnh — hai lớp đổ phía sau tạo chiều sâu 2.5D */}
      <div style={{ position: "relative", marginTop: 54, marginBottom: 20 }}>
        <div
          style={{
            position: "absolute",
            left: 18,
            top: 22,
            width: 260,
            height: 260,
            borderRadius: 56,
            background: `linear-gradient(135deg, ${a}, ${b})`,
            opacity: 0.55,
            transform: `scale(${medal})`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 9,
            top: 11,
            width: 260,
            height: 260,
            borderRadius: 56,
            background: P2.card,
            boxShadow: "0 20px 50px rgba(120,100,160,0.22)",
            transform: `scale(${medal})`,
          }}
        />
        <div
          style={{
            position: "relative",
            width: 260,
            height: 260,
            borderRadius: 56,
            background: `linear-gradient(150deg, #FFFFFF, ${a}33)`,
            border: `2px solid ${a}66`,
            boxShadow: "inset 0 -18px 40px ${b}22",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            transform: `translateY(${float}px) scale(${medal})`,
          }}
        >
          {showImage ? (
            <Img
              src={String(image)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              onError={() => setImgFailed(true)}
            />
          ) : (
            <Icon name={String(icon || "spark")} size={150} tone={tone} />
          )}
        </div>
      </div>

      {/* tiêu đề — từ nảy vào, từ khoá tô gradient + gạch chân quét */}
      <div style={{ marginTop: 34, flexWrap: "wrap", flexDirection: "row", display: "flex" }}>
        {words.map((w: string, i: number) => {
          const p = titleIn(i);
          const on = acc && w.toLowerCase().replace(/[.,;:!?"“”'’()]/g, "") === acc;
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontSize: 82,
                fontWeight: 900,
                lineHeight: 1.18,
                color: on ? "transparent" : P2.ink,
                backgroundImage: on ? `linear-gradient(90deg, ${a}, ${b})` : undefined,
                WebkitBackgroundClip: on ? "text" : undefined,
                backgroundClip: on ? "text" : undefined,
                marginRight: 22,
                opacity: p,
                transform: `translateY(${interpolate(p, [0, 1], [46, 0])}px) scale(${interpolate(p, [0, 1], [0.9, 1])})`,
                position: "relative",
              }}
            >
              {w}
              {on && (
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    bottom: 2,
                    height: 10,
                    width: `${sweep * 100}%`,
                    borderRadius: 6,
                    background: `linear-gradient(90deg, ${a}, ${b})`,
                  }}
                />
              )}
            </span>
          );
        })}
      </div>

      {meta ? (
        <div
          style={{
            marginTop: 26,
            fontSize: 28,
            fontWeight: 700,
            color: P2.dim,
            opacity: interpolate(frame, [34 + words.length * step, 48 + words.length * step], [0, 1], CL),
          }}
        >
          {String(meta)}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ─── HEADLINE — chữ lớn kinetic cho tin chính ─────────────────────────────────
export const PastelHeadline: React.FC<any> = ({ kicker, text, highlightWords, tone = "coral" }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const [a, b] = toneOf(tone);
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const hl = new Set(
    (Array.isArray(highlightWords) ? highlightWords : [highlightWords])
      .flatMap((w: string) => String(w || "").split(/\s+/))
      .map((w: string) => w.toLowerCase().replace(/[.,;:!?"“”'’()]/g, ""))
      .filter(Boolean)
  );
  const step = Math.max(2, Math.min(4.5, (durationInFrames * 0.4) / Math.max(1, words.length)));
  // Khối màu nền trượt ra trước, chữ hiện sau
  const slab = interpolate(frame, [0, 18], [0, 1], CL);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 76px" }}>
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          top: "50%",
          height: 340,
          transform: "translateY(-50%)",
          borderRadius: 44,
          background: `linear-gradient(120deg, ${a}2E, ${b}1A)`,
          opacity: slab,
        }}
      />
      {kicker ? (
        <div
          style={{
            fontSize: 26,
            fontWeight: 800,
            letterSpacing: 4,
            color: b,
            marginBottom: 26,
            opacity: interpolate(frame, [0, 10], [0, 1], CL),
          }}
        >
          {String(kicker)}
        </div>
      ) : null}
      <div style={{ display: "flex", flexWrap: "wrap", flexDirection: "row" }}>
        {words.map((w: string, i: number) => {
          const p = spring({
            frame: Math.max(0, frame - (8 + i * step)),
            fps,
            config: { damping: 13, mass: 0.7 },
          });
          const on = hl.has(w.toLowerCase().replace(/[.,;:!?"“”'’()]/g, ""));
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontSize: 88,
                fontWeight: 900,
                lineHeight: 1.16,
                color: on ? "transparent" : P2.ink,
                backgroundImage: on ? `linear-gradient(90deg, ${a}, ${b})` : undefined,
                WebkitBackgroundClip: on ? "text" : undefined,
                backgroundClip: on ? "text" : undefined,
                marginRight: 20,
                opacity: p,
                transform: `translateY(${interpolate(p, [0, 1], [52, 0])}px)`,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ─── TIMELINE — mốc thời gian nảy lên, đường nối vẽ dần ──────────────────────
export const PastelTimeline: React.FC<any> = ({ title, events = [] }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const items: any[] = Array.isArray(events) ? events.slice(0, 5) : [];
  const tones = ["coral", "lavender", "mint", "sky", "cream"];
  const per = durationInFrames / Math.max(1, items.length);
  const lineH = interpolate(frame, [6, 6 + per * items.length * 0.9], [0, 1], CL);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 76px" }}>
      {title ? (
        <div
          style={{
            fontSize: 40,
            fontWeight: 900,
            letterSpacing: 2,
            color: P2.ink,
            marginBottom: 44,
            opacity: interpolate(frame, [0, 8], [0, 1], CL),
          }}
        >
          {String(title)}
        </div>
      ) : null}
      <div style={{ position: "relative", paddingLeft: 58 }}>
        {/* đường nối dọc */}
        <div
          style={{
            position: "absolute",
            left: 15,
            top: 8,
            bottom: 8,
            width: 6,
            borderRadius: 3,
            background: `linear-gradient(180deg, ${P2.coral}, ${P2.violet}, ${P2.mint})`,
            transform: `scaleY(${lineH})`,
            transformOrigin: "top",
          }}
        />
        {items.map((e: any, i: number) => {
          const [a, b] = toneOf(tones[i % tones.length]);
          const p = spring({
            frame: Math.max(0, frame - (10 + i * per * 0.8)),
            fps,
            config: { damping: 12, mass: 0.8 },
          });
          return (
            <div
              key={i}
              style={{
                position: "relative",
                marginBottom: 30,
                opacity: p,
                transform: `translateX(${interpolate(p, [0, 1], [50, 0])}px)`,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: -58,
                  top: 6,
                  width: 26,
                  height: 26,
                  borderRadius: "50%",
                  background: P2.card,
                  border: `6px solid ${b}`,
                  boxShadow: `0 8px 20px ${b}55`,
                }}
              />
              <Card tone={tones[i % tones.length]}>
                <div style={{ padding: "22px 28px" }}>
                  <div style={{ fontSize: 24, fontWeight: 800, color: b, letterSpacing: 1 }}>
                    {String(e.date || "")}
                  </div>
                  <div style={{ fontSize: 34, fontWeight: 900, color: P2.ink, marginTop: 4 }}>
                    {String(e.title || "")}
                  </div>
                  {e.description ? (
                    <div style={{ fontSize: 26, fontWeight: 600, color: P2.dim, marginTop: 4 }}>
                      {String(e.description)}
                    </div>
                  ) : null}
                </div>
              </Card>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ─── STAT — một con số đếm lên trong khung pastel ────────────────────────────
export const PastelStat: React.FC<any> = ({ value, unit, label, note, delta, tone = "sky" }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const [a, b] = toneOf(tone);
  const V = num(value, 0);
  const span = Math.min(60, durationInFrames * 0.3);
  const n = interpolate(frame, [8, 8 + span], [0, V], CL);
  const pop = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 12, mass: 0.9 } });
  const fmt = V % 1 === 0 ? Math.round(n).toLocaleString("vi-VN") : n.toFixed(1);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 76px" }}>
      <div
        style={{
          position: "absolute",
          width: 620,
          height: 620,
          borderRadius: "50%",
          border: `3px dashed ${a}88`,
          opacity: 0.5,
          transform: `rotate(${frame * 0.15}deg)`,
        }}
      />
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 16,
          opacity: pop,
          transform: `scale(${interpolate(pop, [0, 1], [0.7, 1])})`,
        }}
      >
        <span
          style={{
            fontSize: 190,
            fontWeight: 900,
            lineHeight: 1,
            color: "transparent",
            backgroundImage: `linear-gradient(135deg, ${a}, ${b})`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
          }}
        >
          {fmt}
        </span>
        <span style={{ fontSize: 56, fontWeight: 900, color: b }}>{String(unit || "")}</span>
      </div>
      <div
        style={{
          marginTop: 40,
          fontSize: 36,
          fontWeight: 800,
          color: P2.ink,
          textAlign: "center",
          lineHeight: 1.35,
          maxWidth: 760,
          opacity: interpolate(frame, [20, 34], [0, 1], CL),
        }}
      >
        {String(label || "")}
      </div>
      {delta ? (
        <div
          style={{
            marginTop: 18,
            fontSize: 30,
            fontWeight: 800,
            color: P2.coralDeep,
            opacity: interpolate(frame, [34, 48], [0, 1], CL),
          }}
        >
          {String(delta)}
        </div>
      ) : null}
      {note ? (
        <div
          style={{
            marginTop: 26,
            fontSize: 24,
            fontWeight: 600,
            color: P2.faint,
            opacity: interpolate(frame, [42, 56], [0, 1], CL),
          }}
        >
          {String(note)}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ─── COMPARE — hai khối cạnh nhau, nhãn giữa ─────────────────────────────────
export const PastelCompare: React.FC<any> = ({ title, left, right }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = left || {};
  const R = right || {};
  const lIn = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 13, mass: 0.8 } });
  const rIn = spring({ frame: Math.max(0, frame - 20), fps, config: { damping: 13, mass: 0.8 } });

  const side = (s: any, p: number, tone: string, from: number) => {
    const [a, b] = toneOf(tone);
    const pts: string[] = Array.isArray(s.points) ? s.points : [];
    return (
      <div style={{ width: "100%", opacity: p, transform: `translateX(${interpolate(p, [0, 1], [from, 0])}px)` }}>
        <Card tone={tone}>
          <div style={{ padding: "26px 30px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 18, height: 18, borderRadius: 6, background: `linear-gradient(135deg, ${a}, ${b})` }} />
              <span style={{ fontSize: 36, fontWeight: 900, color: P2.ink }}>{String(s.name || "")}</span>
            </div>
            {s.tag ? (
              <div
                style={{
                  marginTop: 10,
                  alignSelf: "flex-start",
                  display: "inline-block",
                  background: `${b}1F`,
                  color: b,
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: 2,
                  padding: "6px 16px",
                  borderRadius: 999,
                }}
              >
                {String(s.tag)}
              </div>
            ) : null}
            <div style={{ marginTop: 18 }}>
              {pts.map((pt: string, i: number) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    gap: 12,
                    alignItems: "flex-start",
                    marginTop: i === 0 ? 0 : 12,
                    opacity: interpolate(frame, [from === 0 ? 14 : 28 + i * 8, (from === 0 ? 14 : 28 + i * 8) + 12], [0, 1], CL),
                  }}
                >
                  <div style={{ marginTop: 12, width: 12, height: 12, borderRadius: "50%", background: b, flexShrink: 0 }} />
                  <span style={{ fontSize: 27, fontWeight: 600, color: P2.dim, lineHeight: 1.35 }}>{String(pt)}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 64px" }}>
      {title ? (
        <div
          style={{
            fontSize: 42,
            fontWeight: 900,
            color: P2.ink,
            marginBottom: 34,
            opacity: interpolate(frame, [0, 8], [0, 1], CL),
          }}
        >
          {String(title)}
        </div>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 40, position: "relative" }}>
        {side(L, lIn, String(L.tone || "amber"), -60)}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            background: P2.card,
            borderRadius: 999,
            padding: "12px 26px",
            fontSize: 22,
            fontWeight: 900,
            letterSpacing: 2,
            color: P2.ink,
            boxShadow: "0 14px 34px rgba(120,100,160,0.22)",
            opacity: interpolate(frame, [16, 28], [0, 1], CL),
            zIndex: 5,
          }}
        >
          KHÁC Ở CHỖ NÀY
        </div>
        {side(R, rIn, String(R.tone || "sky"), 60)}
      </div>
    </AbsoluteFill>
  );
};

// ─── QUOTE — trích dẫn nguyên văn ────────────────────────────────────────────
export const PastelQuote: React.FC<any> = ({ text, author, source, tone = "lavender" }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const [a, b] = toneOf(tone);
  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 12, mass: 0.9 } });
  const lineW = interpolate(frame, [14, Math.min(40, durationInFrames * 0.3)], [0, 1], CL);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 76px" }}>
      <div
        style={{
          fontSize: 200,
          fontWeight: 900,
          lineHeight: 0.6,
          color: `transparent`,
          backgroundImage: `linear-gradient(135deg, ${a}, ${b})`,
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          opacity: p,
        }}
      >
        “
      </div>
      <div
        style={{
          fontSize: 60,
          fontWeight: 900,
          color: P2.ink,
          lineHeight: 1.32,
          marginTop: 30,
          opacity: p,
          transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px)`,
        }}
      >
        {String(text || "")}
      </div>
      <div style={{ marginTop: 44, display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: 90 * lineW, height: 6, borderRadius: 3, background: `linear-gradient(90deg, ${a}, ${b})` }} />
        <div style={{ opacity: interpolate(frame, [22, 36], [0, 1], CL) }}>
          <div style={{ fontSize: 30, fontWeight: 900, color: P2.ink }}>{String(author || "")}</div>
          {source ? (
            <div style={{ fontSize: 24, fontWeight: 600, color: P2.faint }}>{String(source)}</div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─── ENDCARD — logo thật + thương hiệu + kêu theo dõi (cảnh CUỐI bắt buộc) ────
export const PastelEndCard: React.FC<any> = ({ brand, headline, cta, contact, tone = "coral" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [a, b] = toneOf(tone);
  const pop = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 12, mass: 0.9 } });
  const float = Math.sin(frame / 20) * 6;
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 76px" }}>
      {/* logo-full trong thẻ trắng nổi, lớp đổ phía sau = 2.5D */}
      <div
        style={{
          position: "absolute",
          width: 520,
          height: 300,
          borderRadius: 48,
          background: `linear-gradient(135deg, ${a}, ${b})`,
          opacity: 0.32,
          transform: `translate(24px, 30px) scale(${pop})`,
        }}
      />
      <div
        style={{
          position: "relative",
          background: P2.card,
          borderRadius: 48,
          padding: "48px 64px",
          boxShadow: "0 30px 70px rgba(120,100,160,0.25)",
          transform: `translateY(${float}px) scale(${pop})`,
          opacity: pop,
        }}
      >
        {imgFailed ? (
          <div
            style={{
              width: 200,
              height: 200,
              borderRadius: 44,
              background: `linear-gradient(150deg, #FFFFFF, ${a}44)`,
              border: `2px solid ${a}88`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 100,
              fontWeight: 900,
              color: b,
            }}
          >
            {String(brand || "N").charAt(0)}
          </div>
        ) : (
          <Img
            src={LOGO_FULL}
            style={{ width: 560, height: "auto", objectFit: "contain" }}
            onError={() => setImgFailed(true)}
          />
        )}
      </div>
      <div
        style={{
          marginTop: 16,
          fontSize: 58,
          fontWeight: 900,
          color: P2.ink,
          textAlign: "center",
          lineHeight: 1.3,
          maxWidth: 780,
          opacity: interpolate(frame, [18, 32], [0, 1], CL),
        }}
      >
        {String(headline || "")}
      </div>
      <div
        style={{
          marginTop: 46,
          background: `linear-gradient(90deg, ${a}, ${b})`,
          color: "#FFFFFF",
          fontSize: 32,
          fontWeight: 900,
          letterSpacing: 3,
          padding: "22px 58px",
          borderRadius: 999,
          boxShadow: `0 20px 46px ${b}66`,
          opacity: interpolate(frame, [30, 44], [0, 1], CL),
          transform: `scale(${interpolate(frame, [30, 48], [0.92, 1], CL)})`,
        }}
      >
        {String(cta || "")}
      </div>
      {contact ? (
        <div
          style={{
            marginTop: 26,
            fontSize: 26,
            fontWeight: 700,
            color: P2.faint,
            opacity: interpolate(frame, [40, 54], [0, 1], CL),
          }}
        >
          {String(contact)}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ─── Dispatcher ──────────────────────────────────────────────────────────────
export const renderPastelScene = (s: any) => {
  switch (String(s?.type || "").toLowerCase()) {
    case "intro":
      return <PastelIntro {...s} />;
    case "headline":
      return <PastelHeadline {...s} />;
    case "timeline":
      return <PastelTimeline {...s} />;
    case "stat":
      return <PastelStat {...s} />;
    case "compare":
      return <PastelCompare {...s} />;
    case "quote":
      return <PastelQuote {...s} />;
    case "endcard":
      return <PastelEndCard {...s} />;
    default:
      return <PastelHeadline text={String(s?.text || "")} highlightWords={s?.highlightWords} />;
  }
};

// ─── TEMPLATE ────────────────────────────────────────────────────────────────
export const pastelScriptFrames = (script: any, fps = 30) => {
  const total = (script?.scenes || []).reduce(
    (n: number, s: any) => n + Math.max(1, Math.round((s.seconds ?? 4) * fps)),
    0
  );
  return Math.max(1, total);
};

export const PastelVideo: React.FC<any> = (script) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const scenes: any[] = script?.scenes || [];

  let acc = 0;
  const timed = scenes.map((s) => {
    const dur = Math.max(1, Math.round((s.seconds ?? 4) * fps));
    const item = { s, from: acc, dur };
    acc += dur;
    return item;
  });
  const current = Math.max(
    0,
    timed.findIndex((t) => frame >= t.from && frame < t.from + t.dur)
  );
  const tint = scenes[current]?.tone || scenes[current]?.tint || "violet";

  return (
    <AbsoluteFill style={{ backgroundColor: P2.bg, fontFamily: FONT }}>
      <PastelBackground tone={tint} />

      {/* header thương hiệu — logo-mark thật */}
      <div
        style={{
          position: "absolute",
          top: 56,
          left: 76,
          display: "flex",
          alignItems: "center",
          gap: 14,
          zIndex: 40,
        }}
      >
        <Img src={LOGO_MARK} style={{ height: 46, width: "auto", objectFit: "contain" }} />
        <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: 3, color: P2.ink }}>
          {String(script?.brand || "NEXO STUDIO")}
        </span>
      </div>

      {/* chấm tiến trình */}
      <div style={{ position: "absolute", top: 68, right: 76, display: "flex", gap: 10, zIndex: 40 }}>
        {scenes.map((_, i) => (
          <div
            key={i}
            style={{
              width: i === current ? 34 : 12,
              height: 12,
              borderRadius: 6,
              background: i === current ? P2.violet : "rgba(52,50,92,0.18)",
              transition: "width 0.2s",
            }}
          />
        ))}
      </div>

      {/* thanh tiến trình toàn video */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: 8,
          width: `${Math.min(100, (frame / Math.max(1, durationInFrames)) * 100)}%`,
          background: "linear-gradient(90deg, #FF9E93, #BFAEEE, #8FDCBE)",
          borderBottomRightRadius: 8,
          zIndex: 50,
        }}
      />

      {timed.map(({ s, from, dur }, i) => (
        <Sequence key={i} from={from} durationInFrames={dur} name={`${i + 1}. ${s.type}`}>
          {s.audio ? <Audio src={staticFile(String(s.audio))} /> : null}
          <SceneWrap dur={dur}>{renderPastelScene(s)}</SceneWrap>
          {Array.isArray(s.words) && s.words.length ? <PastelKaraoke words={s.words} /> : null}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

/** Vào mượt, ra fade nhẹ — giữ nhịp, không cắt cụt. */
const SceneWrap: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const frame = useCurrentFrame();
  const exitAt = Math.max(4, dur - 14);
  const inO = interpolate(frame, [0, 8], [0, 1], CL);
  const outO = interpolate(frame, [exitAt, dur], [1, 0], CL);
  return (
    <AbsoluteFill style={{ opacity: Math.min(inO, outO) }}>{children}</AbsoluteFill>
  );
};

const PastelKaraoke: React.FC<{ words: { w: string; s: number; e: number }[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <div
      style={{
        position: "absolute",
        left: 76,
        right: 76,
        bottom: 132,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0 12px",
        fontFamily: FONT,
        fontSize: 40,
        fontWeight: 800,
        lineHeight: 1.38,
        textAlign: "center",
        zIndex: 30,
      }}
    >
      {words.map((w, i) => {
        const on = t >= w.s && t < w.e;
        const done = t >= w.e;
        return (
          <span
            key={i}
            style={{
              color: on ? P2.violet : done ? P2.ink : "rgba(52,50,92,0.4)",
              transform: on ? "translateY(-2px)" : "none",
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};
