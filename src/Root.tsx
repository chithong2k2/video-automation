import { Composition } from "remotion";
import { VideoTemplate } from "./VideoTemplate";
import { NewsVideo, newsFrames } from "./News/NewsVideo";
import { SAMPLE } from "./News/sample";
import { NewsBroadcast } from "./NewsBroadcast/NewsBroadcast";

export const Root: React.FC = () => {
  return (
    <>
      {/* Video tin tức dọc 9:16 — AI viết kịch bản, scripts/freeform.mjs render */}
      <Composition
        id="NewsVideo"
        component={NewsVideo}
        durationInFrames={1080}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={({ props }: any) => ({
          durationInFrames: newsFrames(props, 30),
        })}
        defaultProps={SAMPLE}
      />

      {/* Bản tin thời sự chuẩn TV / YouTube (16:9 Landscape) */}
      <Composition
        id="NewsBroadcast"
        component={NewsBroadcast}
        durationInFrames={180} // 6 giây cho clip test mẫu
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          videoSrc: "sample_reporter.mp4",
          channelName: "THỜI SỰ 24H",
          location: "HÀ NỘI",
          breakingText: "BẢN TIN ĐẶC BIỆT",
          headline: "ĐỘT PHÁ MỚI TRONG CÔNG NGHỆ VIDEO TỰ ĐỘNG HÓA 2026",
          subHeadline: "Ứng dụng Remotion cho phép tạo bản tin truyền hình chuyên nghiệp theo thời gian thực",
          tickerText: "TIN VẮN: Giá vàng hôm nay ổn định • Thị trường công nghệ bùng nổ làn sóng AI video • Hà Nội đón đợt không khí mát mẻ • Đội tuyển thể thao sẵn sàng cho giải đấu quốc tế • Cập nhật liên tục 24/7...",
          speakerName: "NGUYỄN VĂN A",
          speakerTitle: "Phóng viên thường trú",
          themeColor: "#D32F2F",
        }}
      />

      {/* Hệ cũ (video bài học, scripts/pipeline.mjs): kịch bản cố định + phụ đề karaoke */}
      <Composition
        id="VideoTemplate"
        component={VideoTemplate}
        durationInFrames={1140} // 38 giây mặc định @ 30fps
        fps={30}
        width={1080}
        height={1920} // Chuẩn 9:16 dọc cho Reels & TikTok
        calculateMetadata={({ props }: any) => {
          return {
            durationInFrames: props.durationInFrames || 1140,
          };
        }}
        defaultProps={{
          audioUrl: "",
          subtitles: [],
        }}
      />
    </>
  );
};
