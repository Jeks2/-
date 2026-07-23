import type { NodeKind } from "@/lib/types";
import { MockProvider } from "./mock";
import { OpenAIProvider } from "./openai";
import type { ModelProvider } from "./types";

const openai = new OpenAIProvider();
const mock = new MockProvider();

export function getProvider(provider: string | undefined, kind: NodeKind): ModelProvider {
  if (provider === "openai" && process.env.OPENAI_API_KEY && openai.supports.includes(kind)) return openai;
  // Gemini/fal/Wan/Kling/SiliconFlow/OpenRouter use this contract when adapters are added.
  return mock;
}

export type { ModelProvider, ProviderRequest, ProviderResult } from "./types";
