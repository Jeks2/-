import type { NodeKind } from "@/lib/types";

export type ProviderRequest = { kind: NodeKind; model: string; input: string };
export type ProviderResult = { output: string; actualCost: number; raw?: unknown };

export interface ModelProvider {
  id: string;
  supports: NodeKind[];
  estimate(request: ProviderRequest): number;
  execute(request: ProviderRequest): Promise<ProviderResult>;
}
