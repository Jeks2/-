import type { ModelProvider, ProviderRequest } from "./types";
import type { NodeKind } from "@/lib/types";

const TEXT_KINDS = ["scriptWriter", "storyboard", "styleGuide", "imagePrompt"] as const;
const prices: Record<string, { input: number; output: number }> = {
  "gpt-4.1-mini": { input: .4, output: 1.6 },
  "gpt-5.6-luna": { input: 1, output: 6 },
  "gpt-5.6-terra": { input: 2.5, output: 15 },
  "gpt-5.6-sol": { input: 5, output: 30 },
};

const systemByKind: Record<string, string> = {
  scriptWriter: "你是专业 AI 视频编剧。根据输入写出可拍摄、节奏明确的短视频脚本。输出中文，使用清晰时间轴。",
  storyboard: "你是电影分镜师。把脚本拆为镜头，每个镜头必须含编号、画面、运镜、角色/服装/场景、时长、旁白或字幕。",
  styleGuide: "你是视觉导演。输出统一的色彩、镜头语言、人物、服装、光影和参考关键词，强调跨镜头一致性。",
  imagePrompt: "你是 AI 图像提示词专家。依据分镜和风格，为每个镜头输出中文和英文提示词，并包含一致性锚点和负面提示词。",
};

function approxTokens(text: string) { return Math.max(1, Math.ceil(text.length / 3)); }

export class OpenAIProvider implements ModelProvider {
  id = "openai";
  supports: NodeKind[] = [...TEXT_KINDS];

  estimate(request: ProviderRequest) {
    const rate = prices[request.model] ?? prices["gpt-4.1-mini"];
    return (approxTokens(request.input) * rate.input + 1200 * rate.output) / 1_000_000;
  }

  async execute(request: ProviderRequest) {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OPENAI_API_KEY 未配置");
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: request.model, instructions: systemByKind[request.kind] ?? "输出高质量视频创作素材。", input: request.input, max_output_tokens: 1800, store: false }),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.error?.message ?? "OpenAI 调用失败");
    const output = json.output_text ?? json.output?.flatMap((item: { content?: { type: string; text?: string }[] }) => item.content ?? []).filter((item: { type: string }) => item.type === "output_text").map((item: { text: string }) => item.text).join("\n") ?? "";
    const rate = prices[request.model] ?? prices["gpt-4.1-mini"];
    const actualCost = ((json.usage?.input_tokens ?? approxTokens(request.input)) * rate.input + (json.usage?.output_tokens ?? approxTokens(output)) * rate.output) / 1_000_000;
    return { output, actualCost, raw: { id: json.id, usage: json.usage } };
  }
}
