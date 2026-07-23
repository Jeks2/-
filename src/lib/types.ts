import type { Edge, Node } from "@xyflow/react";

export type NodeKind =
  | "textInput" | "scriptWriter" | "storyboard" | "styleGuide"
  | "imagePrompt" | "imageGeneration" | "imageToVideo" | "output"
  | "costEstimate" | "note";

export type NodeStatus = "idle" | "running" | "complete" | "blocked" | "error";

export type WorkflowNodeData = {
  [key: string]: unknown;
  kind: NodeKind;
  label: string;
  eyebrow: string;
  description: string;
  content: string;
  provider?: string;
  model?: string;
  status: NodeStatus;
  estimatedCost: number;
  actualCost?: number;
  output?: string;
  duration?: number;
  aspectRatio?: "16:9" | "9:16";
  resolution?: "720p" | "1080p";
  motion?: number;
};

export type WorkflowNode = Node<WorkflowNodeData, "workflow">;
export type WorkflowEdge = Edge;

export type Project = {
  id: string;
  title: string;
  description: string;
  updated_at: string;
  created_at: string;
};

export type RunRecord = {
  id: string;
  project_id: string;
  node_label: string;
  provider: string;
  model: string;
  status: "completed" | "failed" | "blocked";
  input: string;
  output: string;
  estimated_cost: number;
  actual_cost: number | null;
  created_at: string;
};

export type AppSettings = {
  defaultTextModel: string;
  defaultImageModel: string;
  defaultVideoModel: string;
  maxCostPerRun: number;
  maxCostPerDay: number;
  providers: string[];
};
