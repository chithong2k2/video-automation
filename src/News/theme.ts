import type React from "react";
import { Easing, interpolate } from "remotion";
import { loadFont as loadBody } from "@remotion/google-fonts/BeVietnamPro";

/**
 * Hệ thiết kế bản tin doanh nghiệp — PHẲNG: không gradient, không blur.
 * Mỗi cảnh một màu nền; thẻ bo góc lớn, không viền, bóng mềm — phong cách iOS/Linear.
 */
export const INK = "#09090B";
export const WHITE = "#FFFFFF";
export const CARD = "#F4F4F5"; // thẻ xám rất nhạt trên nền trắng

// Tông B "trắng tối giản + cam" (người dùng chọn 2026-12-17): một nền trắng cho cả video, MỘT màu nhấn cam.
export const PAL = {
  yellow: "#FF5B1F", // vai trò "nhấn" → cam
  blue: "#09090B",
  pink: "#FF5B1F",
  lime: "#E4E4E7",
  cream: "#FFFFFF",
  orange: "#FF5B1F",
  sky: "#F4F4F5",
  red: "#DC2626",
  green: "#16A34A",
  cyan: "#71717A",
  charcoal: "#09090B",
};

export type Scheme = { bg: string; fg: string; accent: string; alt: string };

const MAIN: Scheme = { bg: WHITE, fg: INK, accent: "#FF5B1F", alt: "#E4E4E7" };
/** Mọi cảnh dùng chung một bảng — nhịp đến từ bố cục và chuyển động, không từ đổi màu nền. */
export const SCHEMES: Scheme[] = [MAIN];
export const BRAND: Scheme = MAIN;

/** Tên tone AI hay dùng -> màu phẳng. */
export const tone = (t?: string, fallback: string = PAL.yellow) =>
  ({
    sky: PAL.cyan,
    blue: PAL.blue,
    cyan: PAL.cyan,
    violet: PAL.pink,
    pink: PAL.pink,
    amber: PAL.yellow,
    yellow: PAL.yellow,
    orange: PAL.orange,
    red: PAL.red,
    green: PAL.green,
    lime: PAL.lime,
  } as Record<string, string>)[String(t || "").toLowerCase()] || fallback;

const body = loadBody("normal", { weights: ["600", "800", "900"], subsets: ["vietnamese", "latin"] });
const EMOJI = "'Noto Color Emoji', 'Segoe UI Emoji', 'Apple Color Emoji'";
export const DISPLAY = `${body.fontFamily}, ${EMOJI}`;
export const BODY = `${body.fontFamily}, ${EMOJI}`;

export const W = 1080;
export const PAD = 64;

/** Khối sticker: viền đen dày, bóng đổ cứng lệch, bo góc. */
export const sticker = (bg: string, _rot = 0, _shadow = 10): React.CSSProperties => ({
  backgroundColor: bg === WHITE ? CARD : bg,
  borderRadius: 28,
  // bóng mềm kiểu iOS — không viền, không bóng cứng lệch (trông như UI 9x)
  boxShadow: "none", // phẳng hoàn toàn; tham số shadow giữ cho tương thích
});

const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const BACK = Easing.bezier(0.34, 1.56, 0.64, 1); // vượt quá rồi bật lại

/** 0 -> 1 ease-out mạnh. */
export const prog = (frame: number, at: number, len = 12) =>
  interpolate(frame, [at, at + len], [0, 1], { ...CL, easing: OUT });

/** 0 -> 1 có nảy (vượt quá ~10% rồi về) — cho sticker bật vào. */
export const bounce = (frame: number, at: number, len = 12) =>
  interpolate(frame, [at, at + len], [0, 1], { ...CL, easing: BACK });

/** Sticker bật vào: phóng từ nhỏ + xoay nhẹ, có nảy. */
export const pop = (frame: number, at: number, _rot = 0, len = 12): React.CSSProperties => {
  const b = bounce(frame, at, len);
  return {
    opacity: Math.min(1, prog(frame, at, 4)),
    scale: `${0.9 + 0.1 * Math.max(0, b)}`,
    translate: `0px ${(1 - Math.min(1, b)) * 24}px`,
  };
};

/** Trượt lên + hiện. */
export const rise = (p: number, dist = 60): React.CSSProperties => ({
  opacity: p,
  translate: `0px ${(1 - p) * dist}px`,
});

/** Lắc lư nhẹ liên tục cho sticker còn "sống" khi đứng yên. */
export const wobble = (frame: number, seed = 0, amp = 3) => Math.sin(frame / 20 + seed) * amp * 0.3;

/** Mốc xuất hiện phần tử thứ i/n: rải trên ~55% đầu cảnh, còn lại để người xem đọc. */
export const stagger = (i: number, n: number, dur: number, start = 6) =>
  Math.round(start + (i * Math.max(0, dur * 0.55 - start)) / Math.max(1, n));

/** Cỡ chữ co theo độ dài để chữ dài không tràn khung. */
export const fit = (text: string, base: number, min: number, perChar = 28) => {
  const len = String(text || "").length;
  return Math.max(min, Math.round(base * Math.min(1, perChar / Math.max(1, len)) ** 0.5));
};

/** Số kiểu Việt: 10.500 · 16,8 */
export const viNum = (v: number, decimals = 0) =>
  Number(v || 0).toLocaleString("vi-VN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export const decimalsOf = (v: unknown) => {
  const s = String(v ?? "");
  return s.includes(".") ? Math.min(2, s.split(".")[1].length) : 0;
};
