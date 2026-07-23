import type { Project, RunRecord, WorkflowEdge, WorkflowNode } from "./types";

const now = "2026-07-21T14:00:00.000Z";

export const demoProjects: Project[] = [
  { id: "neon-city", title: "霓虹城市 / 01", description: "赛博都市短片：孤独信使与消失的记忆", created_at: now, updated_at: now },
  { id: "tea-mountains", title: "一叶入山", description: "东方茶文化的 45 秒视觉诗", created_at: now, updated_at: "2026-07-20T14:00:00.000Z" },
];

export const initialNodes: WorkflowNode[] = [
  { id: "topic", type: "workflow", position: { x: 20, y: 140 }, data: { kind: "textInput", eyebrow: "输入", label: "主题输入", description: "创意种子", content: "赛博朋克城市夜景，一名信使寻找被删除的记忆。45 秒，情绪克制。", status: "complete", estimatedCost: 0 } },
  { id: "script", type: "workflow", position: { x: 240, y: 80 }, data: { kind: "scriptWriter", eyebrow: "文本生成", label: "脚本编写", description: "建立叙事与节奏", content: "根据主题生成 45 秒短片脚本，三幕结构，旁白简洁。", provider: "openai", model: "gpt-5.6-luna", status: "idle", estimatedCost: .018 } },
  { id: "board", type: "workflow", position: { x: 460, y: 60 }, data: { kind: "storyboard", eyebrow: "结构化", label: "分镜脚本", description: "拆解镜头", content: "输出 6 个镜头：画面、运镜、人物/服装/场景、时长、旁白。", provider: "openai", model: "gpt-5.6-luna", status: "idle", estimatedCost: .026 } },
  { id: "style", type: "workflow", position: { x: 460, y: 330 }, data: { kind: "styleGuide", eyebrow: "视觉系统", label: "风格指南", description: "锁定一致性", content: "深蓝与洋红；电影感低照度；雨夜反射；克制的未来主义服装。", provider: "openai", model: "gpt-5.6-luna", status: "complete", estimatedCost: .012 } },
  { id: "prompt", type: "workflow", position: { x: 680, y: 90 }, data: { kind: "imagePrompt", eyebrow: "提示词", label: "图像提示词", description: "中英双语", content: "将每个分镜转成可复现的双语图片提示词，保持角色一致。", provider: "openai", model: "gpt-5.6-luna", status: "idle", estimatedCost: .02 } },
  { id: "image", type: "workflow", position: { x: 900, y: 50 }, data: { kind: "imageGeneration", eyebrow: "关键帧", label: "图像生成", description: "生成分镜关键帧", content: "Flux Dev · 16:9 · cinematic", provider: "fal", model: "fal-ai/flux/dev", status: "idle", estimatedCost: .24 } },
  { id: "video", type: "workflow", position: { x: 900, y: 330 }, data: { kind: "imageToVideo", eyebrow: "高成本", label: "图生视频", description: "短视频片段", content: "5 秒 · 16:9 · 720p · 中等运动", provider: "fal", model: "fal-ai/wan/v2.1/image-to-video", status: "blocked", estimatedCost: 1.2, duration: 5, aspectRatio: "16:9", resolution: "720p", motion: 50 } },
  { id: "output", type: "workflow", position: { x: 1120, y: 110 }, data: { kind: "output", eyebrow: "交付", label: "输出", description: "整理素材", content: "等待上游结果", status: "idle", estimatedCost: 0 } },
  { id: "cost", type: "workflow", position: { x: 240, y: 350 }, data: { kind: "costEstimate", eyebrow: "预算", label: "成本估算", description: "调用前拦截", content: "预计总成本 $1.52 / 单次预算 $2.00", status: "complete", estimatedCost: 1.52, actualCost: .05 } },
  { id: "note", type: "workflow", position: { x: 20, y: 400 }, data: { kind: "note", eyebrow: "备注", label: "创作笔记", description: "自由记录", content: "让雨水成为贯穿全片的视觉动机；避免过度霓虹。", status: "idle", estimatedCost: 0 } },
];

export const initialEdges: WorkflowEdge[] = [
  { id: "e1", source: "topic", target: "script" },
  { id: "e2", source: "script", target: "board" },
  { id: "e3", source: "board", target: "prompt" },
  { id: "e4", source: "style", target: "prompt" },
  { id: "e5", source: "prompt", target: "image" },
  { id: "e6", source: "image", target: "video" },
  { id: "e7", source: "video", target: "output" },
  { id: "e8", source: "prompt", target: "cost", animated: true },
];

export const demoRuns: RunRecord[] = [
  { id: "r1", project_id: "neon-city", node_label: "风格指南", provider: "openai", model: "gpt-5.6-luna", status: "completed", input: "霓虹城市短片视觉风格", output: "色彩：深蓝、洋红、钠灯橙。光影：低照度雨夜……", estimated_cost: .012, actual_cost: .011, created_at: "2026-07-21T13:28:00.000Z" },
  { id: "r2", project_id: "neon-city", node_label: "脚本编写", provider: "openai", model: "gpt-5.6-luna", status: "completed", input: "45 秒，三幕结构", output: "00:00–00:08：雨水沿高架桥落下……", estimated_cost: .018, actual_cost: .016, created_at: "2026-07-21T13:04:00.000Z" },
  { id: "r3", project_id: "tea-mountains", node_label: "图生视频", provider: "fal", model: "wan-2.1", status: "blocked", input: "5 秒，1080p", output: "超过高成本确认阈值，等待确认", estimated_cost: 1.45, actual_cost: null, created_at: "2026-07-20T14:00:00.000Z" },
];
