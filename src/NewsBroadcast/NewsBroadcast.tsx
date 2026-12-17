import React from "react";
import {
  AbsoluteFill,
  Video,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// `type` (không phải interface) để Remotion nhận làm Record<string, unknown>
export type NewsBroadcastProps = {
  videoSrc?: string;
  channelName?: string;
  location?: string;
  breakingText?: string;
  headline?: string;
  subHeadline?: string;
  tickerText?: string;
  speakerName?: string;
  speakerTitle?: string;
  themeColor?: string; // e.g. '#E50914' (Red), '#0D47A1' (Deep Blue)
};

export const NewsBroadcast: React.FC<NewsBroadcastProps> = ({
  videoSrc = "sample_reporter.mp4",
  channelName = "THỜI SỰ 24H",
  location = "HÀ NỘI",
  breakingText = "BẢN TIN ĐẶC BIỆT",
  headline = "ĐỘT PHÁ MỚI TRONG CÔNG NGHỆ VIDEO TỰ ĐỘNG HÓA 2026",
  subHeadline = "Ứng dụng Remotion cho phép tạo bản tin truyền hình chuyên nghiệp theo thời gian thực",
  tickerText = "TIN VẮN: Giá vàng hôm nay ổn định • Thị trường công nghệ bùng nổ làn sóng AI video • Hà Nội đón đợt không khí mát mẻ • Đội tuyển thể thao sẵn sàng cho giải đấu quốc tế • Cập nhật liên tục 24/7...",
  speakerName = "NGUYỄN VĂN A",
  speakerTitle = "Phóng viên thường trú",
  themeColor = "#D32F2F", // Đỏ thời sự
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // Animations
  const introSpring = spring({
    frame,
    fps,
    config: { damping: 14, mass: 0.8 },
  });

  // Lower-third slide-up animation
  const lowerThirdSlide = interpolate(introSpring, [0, 1], [150, 0]);
  const lowerThirdOpacity = interpolate(introSpring, [0, 1], [0, 1]);

  // Speaker badge delayed slide-in (starts around frame 30 = 1s)
  const speakerSpring = spring({
    frame: frame - 25,
    fps,
    config: { damping: 15, mass: 0.7 },
  });
  const speakerX = interpolate(speakerSpring, [0, 1], [-300, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const speakerOpacity = interpolate(speakerSpring, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Pulsing live dot
  const pulse = Math.sin((frame / fps) * 4) * 0.4 + 0.6;

  // Running ticker calculation (smooth continuous scroll)
  const tickerSpeed = 3.5; // pixels per frame
  const tickerOffset = (frame * tickerSpeed) % 2400;

  // Time clock display (simulation)
  const seconds = Math.floor(frame / fps);
  const fakeMinutes = 30 + Math.floor(seconds / 60);
  const fakeSeconds = seconds % 60;
  const timeString = `19:${String(fakeMinutes).padStart(2, "0")}:${String(fakeSeconds).padStart(2, "0")}`;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#000",
        fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* 1. VIDEO GỐC NỀN HOẶC TRONG KHUNG */}
      <AbsoluteFill>
        <Video
          src={videoSrc.startsWith("http") ? videoSrc : staticFile(videoSrc)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
        {/* Lớp phủ tối nhẹ ở các góc để tôn đồ họa */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, transparent 22%, transparent 70%, rgba(0,0,0,0.85) 100%)",
            pointerEvents: "none",
          }}
        />
      </AbsoluteFill>

      {/* 2. HEADER: LOGO, LIVE BADGE, LOCATION, CLOCK */}
      <div
        style={{
          position: "absolute",
          top: 36,
          left: 48,
          right: 48,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 20,
        }}
      >
        {/* LOGO ĐÀI */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            background: "rgba(10, 16, 30, 0.75)",
            backdropFilter: "blur(12px)",
            padding: "8px 20px",
            borderRadius: 8,
            borderLeft: `5px solid ${themeColor}`,
            boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
          }}
        >
          <div
            style={{
              backgroundColor: themeColor,
              color: "#FFF",
              fontWeight: 900,
              fontSize: 22,
              padding: "4px 10px",
              borderRadius: 4,
              letterSpacing: 1.5,
            }}
          >
            NEWS
          </div>
          <span
            style={{
              color: "#FFFFFF",
              fontWeight: 800,
              fontSize: 22,
              letterSpacing: 2,
            }}
          >
            {channelName}
          </span>
          <span style={{ color: "rgba(255,255,255,0.4)", margin: "0 4px" }}>|</span>
          <span
            style={{
              color: "#FFD54F",
              fontWeight: 700,
              fontSize: 20,
              fontFamily: "monospace",
            }}
          >
            {timeString}
          </span>
        </div>

        {/* TRỰC TIẾP & ĐỊA ĐIỂM */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(12px)",
            padding: "8px 18px",
            borderRadius: 8,
            boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
            border: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          {/* Chấm đỏ nhấp nháy */}
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: "#FF1744",
              opacity: pulse,
              boxShadow: "0 0 12px #FF1744",
            }}
          />
          <span
            style={{
              color: "#FFF",
              fontWeight: 800,
              fontSize: 18,
              letterSpacing: 1.5,
            }}
          >
            TRỰC TIẾP
          </span>
          <span style={{ color: "rgba(255,255,255,0.3)" }}>•</span>
          <span
            style={{
              color: "#90CAF9",
              fontWeight: 700,
              fontSize: 18,
              letterSpacing: 1,
            }}
          >
            {location}
          </span>
        </div>
      </div>

      {/* 3. SPEAKER BADGE (TRƯỢT RA Ở CẠNH TRÁI, TRÊN LOWER THIRD) */}
      <div
        style={{
          position: "absolute",
          bottom: 230,
          left: 48,
          transform: `translateX(${speakerX}px)`,
          opacity: speakerOpacity,
          zIndex: 25,
          background: "linear-gradient(90deg, rgba(13, 71, 161, 0.95) 0%, rgba(21, 101, 192, 0.85) 100%)",
          backdropFilter: "blur(10px)",
          borderLeft: "6px solid #FFD54F",
          borderRadius: "0 8px 8px 0",
          padding: "10px 22px",
          boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        }}
      >
        <div style={{ color: "#FFFFFF", fontWeight: 800, fontSize: 20, letterSpacing: 0.5 }}>
          {speakerName}
        </div>
        <div style={{ color: "#FFD54F", fontWeight: 600, fontSize: 15, textTransform: "uppercase" }}>
          {speakerTitle}
        </div>
      </div>

      {/* 4. LOWER THIRD & BANNER CHÍNH */}
      <div
        style={{
          position: "absolute",
          bottom: 64, // Nhường chỗ cho ticker bar ở đáy
          left: 48,
          right: 48,
          transform: `translateY(${lowerThirdSlide}px)`,
          opacity: lowerThirdOpacity,
          zIndex: 30,
        }}
      >
        {/* TAG TIN NÓNG / BREAKING NEWS */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            backgroundColor: themeColor,
            color: "#FFF",
            padding: "8px 20px",
            fontWeight: 900,
            fontSize: 19,
            letterSpacing: 2,
            borderTopLeftRadius: 6,
            borderTopRightRadius: 6,
            boxShadow: "0 -4px 12px rgba(211,47,47,0.4)",
          }}
        >
          <span style={{ fontSize: 16 }}>⚡</span> {breakingText}
        </div>

        {/* KHUNG TIÊU ĐỀ CHÍNH */}
        <div
          style={{
            background: "linear-gradient(90deg, rgba(10, 20, 38, 0.96) 0%, rgba(15, 30, 60, 0.92) 100%)",
            borderLeft: `8px solid ${themeColor}`,
            padding: "20px 28px",
            borderRadius: "0 10px 10px 0",
            backdropFilter: "blur(14px)",
            boxShadow: "0 14px 36px rgba(0,0,0,0.6)",
            borderTop: "1px solid rgba(255,255,255,0.15)",
          }}
        >
          <div
            style={{
              color: "#FFFFFF",
              fontSize: 34,
              fontWeight: 900,
              lineHeight: 1.25,
              textTransform: "uppercase",
              letterSpacing: 0.8,
              textShadow: "0 2px 8px rgba(0,0,0,0.6)",
              marginBottom: 8,
            }}
          >
            {headline}
          </div>
          <div
            style={{
              color: "#E0E6ED",
              fontSize: 20,
              fontWeight: 500,
              lineHeight: 1.4,
            }}
          >
            {subHeadline}
          </div>
        </div>
      </div>

      {/* 5. RUNNING TICKER BAR (DẢI CHỮ CHẠY LIÊN TỤC Ở ĐÁY) */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 52,
          background: "#080E1A",
          display: "flex",
          alignItems: "center",
          zIndex: 40,
          borderTop: "2px solid #FFD54F",
          overflow: "hidden",
        }}
      >
        {/* Nút nhãn Tin Vắn cố định bên trái */}
        <div
          style={{
            background: "linear-gradient(90deg, #D32F2F 0%, #B71C1C 100%)",
            color: "#FFF",
            height: "100%",
            display: "flex",
            alignItems: "center",
            padding: "0 24px",
            fontWeight: 900,
            fontSize: 18,
            letterSpacing: 1.5,
            flexShrink: 0,
            zIndex: 45,
            boxShadow: "4px 0 12px rgba(0,0,0,0.5)",
          }}
        >
          TIN NHANH 24H
        </div>

        {/* Nội dung chạy qua lại (Marquee mượt mà) */}
        <div
          style={{
            whiteSpace: "nowrap",
            transform: `translateX(${1920 - tickerOffset}px)`,
            display: "flex",
            alignItems: "center",
            color: "#FFFFFF",
            fontSize: 20,
            fontWeight: 600,
            letterSpacing: 0.5,
          }}
        >
          {tickerText} &nbsp;&nbsp;&nbsp;&nbsp;✦&nbsp;&nbsp;&nbsp;&nbsp; {tickerText}
        </div>
      </div>
    </AbsoluteFill>
  );
};
