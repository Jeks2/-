import type { ModelProvider, ProviderRequest } from "./types";

export class MockProvider implements ModelProvider {
  id = "mock";
  supports = ["scriptWriter", "storyboard", "styleGuide", "imagePrompt", "imageGeneration", "imageToVideo"] as ModelProvider["supports"];
  estimate(request: ProviderRequest) { return request.kind === "imageToVideo" ? 1.2 : request.kind === "imageGeneration" ? .24 : .01; }
  async execute(request: ProviderRequest) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    const outputs: Record<string, string> = {
      scriptWriter: "00:00–00:08｜雨水沿高架桥坠落，城市广告牌逐一熄灭。\n00:08–00:24｜信使穿过人群，掌心的旧存储片闪烁。\n00:24–00:38｜他在废弃站台看见童年影像。\n00:38–00:45｜天亮，记忆没有恢复，但他决定继续前行。",
      storyboard: "镜头 01｜大全景｜缓慢俯冲｜雨夜高架、黑色机能服｜6s｜字幕：城市会忘记每个人。\n镜头 02｜中近景｜手持跟拍｜信使穿过拥挤街区｜7s｜环境声。\n镜头 03｜特写｜轻微推进｜存储片映亮手掌｜5s｜旁白：除非你替它记住。",
      styleGuide: "色彩：靛蓝、褪色洋红、少量钠灯橙。\n镜头：长焦压缩空间，运动克制。\n人物：写实东亚面孔，旧黑色机能服。\n光影：低照度、雨水反射、轮廓光。\n关键词：cinematic restraint, wet asphalt, quiet futurism。",
      imagePrompt: "镜头 01 中文：雨夜未来都市高架桥，孤独信使背影，深靛蓝与褪色洋红，写实电影摄影，2.39:1。\nEN: Lone courier beneath a rain-soaked elevated railway in a restrained near-future city, indigo and faded magenta, cinematic realism, anamorphic.\nNegative: oversaturated neon, anime, plastic skin, text, watermark.",
      imageGeneration: "[MOCK_ASSET] 关键帧已生成。配置真实 fal.ai 适配器后，这里会返回 Supabase Storage 资源地址。",
      imageToVideo: "[MOCK_ASSET] 5 秒 720p 视频片段已排队。真实 provider 接入后将保存 MP4 到 Supabase Storage。",
    };
    return { output: outputs[request.kind] ?? "Mock 运行完成", actualCost: 0 };
  }
}
