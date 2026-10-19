import { Composition } from "remotion";
import { VideoTemplate } from "./VideoTemplate";
import { FreeVideo, scriptFrames } from "./VideoTemplate/FreeVideo";
import { BeamVideo, BEAM_FRAMES } from "./VideoTemplate/BeamStory";
import { PastelVideo, pastelScriptFrames } from "./VideoTemplate/PastelKit";

export const Root: React.FC = () => {
  return (
    <>
      {/* Hệ cũ: kịch bản cố định 6 khung + voiceover + phụ đề karaoke */}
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

      {/* Hệ tự do: AI tự dựng cảnh + graphic từ dữ liệu tin tức */}
      <Composition
        id="FreeVideo"
        component={FreeVideo}
        durationInFrames={1080}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={({ props }: any) => ({
          durationInFrames: scriptFrames(props, 30),
        })}
        defaultProps={{
          brand: "NEXO STUDIO",
          scenes: [],
        }}
      />

      {/* Bộ pastel 2.5D tự viết (PastelKit.tsx): nền sáng, card nhiều lớp,
          mở đầu bằng intro tiêu đề + icon/ảnh minh hoạ — JSON đặt template:"pastel" */}
      <Composition
        id="PastelVideo"
        component={PastelVideo}
        durationInFrames={1050}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={({ props }: any) => ({
          durationInFrames: pastelScriptFrames(props, 30),
        })}
        defaultProps={{
          brand: "NEXO STUDIO",
          scenes: [],
        }}
      />

      {/* Video một lần: component viết riêng cho tin Beam 501B */}
      <Composition
        id="BeamVideo"
        component={BeamVideo}
        durationInFrames={BEAM_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
