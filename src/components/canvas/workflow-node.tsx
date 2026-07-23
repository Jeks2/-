"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Check, CircleDollarSign, FileText, Film, Image, MessageSquareText, Palette, PenLine, Play, ScanLine, StickyNote, TriangleAlert, Upload } from "lucide-react";
import type { WorkflowNode as WorkflowNodeType } from "@/lib/types";

const meta = {
  textInput: { color: "#b8f500", Icon: MessageSquareText }, scriptWriter: { color: "#a67cff", Icon: PenLine },
  storyboard: { color: "#ffc75f", Icon: ScanLine }, styleGuide: { color: "#3fd8ee", Icon: Palette },
  imagePrompt: { color: "#46d8c2", Icon: FileText }, imageGeneration: { color: "#f1bf3f", Icon: Image },
  imageToVideo: { color: "#ff735f", Icon: Film }, output: { color: "#c999ff", Icon: Upload },
  costEstimate: { color: "#b8f500", Icon: CircleDollarSign }, note: { color: "#94a09a", Icon: StickyNote },
};

export function WorkflowNode({ data, selected }: NodeProps<WorkflowNodeType>) {
  const { color, Icon } = meta[data.kind];
  const statusText = { idle: "待运行", running: "运行中", complete: "已完成", blocked: "需确认", error: "失败" }[data.status];
  return (
    <div className="w-[208px] rounded-[14px] border bg-[#141918] shadow-[0_14px_45px_rgba(0,0,0,.23)] transition" style={{ borderColor: selected ? color : `${color}65`, boxShadow: selected ? `0 0 0 2px ${color}22, 0 18px 55px rgba(0,0,0,.36)` : undefined }}>
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !border-2 !border-[#101413]" style={{ background: color }} />
      <div className="flex items-center justify-between border-b border-[#2b3130] px-3.5 py-3">
        <div className="flex min-w-0 items-center gap-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md" style={{ color, background: `${color}1a` }}><Icon size={15}/></span><div className="min-w-0"><p className="truncate text-[13px] font-semibold">{data.label}</p><p className="text-[9px] uppercase tracking-[.14em] text-[#6f7974]">{data.eyebrow}</p></div></div>
        <span className="flex items-center gap-1 rounded-full bg-[#242a28] px-2 py-1 text-[9px] text-[#a2aba6]" style={{ color: data.status === "running" || data.status === "blocked" ? color : undefined }}>{data.status === "complete" ? <Check size={10}/> : data.status === "blocked" ? <TriangleAlert size={10}/> : data.status === "running" ? <Play size={9}/> : null}{statusText}</span>
      </div>
      <div className="px-3.5 py-3"><p className="mb-2 text-[10px] text-[#75807a]">{data.description}</p><p className="line-clamp-4 whitespace-pre-wrap text-[11px] leading-[1.65] text-[#c7ceca]">{data.output || data.content}</p>{data.provider ? <div className="mt-3 flex items-center justify-between border-t border-[#2a302f] pt-2.5 text-[9px] text-[#747e79]"><span>{data.provider} · {data.model}</span><span>${data.estimatedCost.toFixed(3)}</span></div> : null}{data.kind === "costEstimate" ? <div className="mt-3"><div className="mb-1 flex justify-between text-[9px]"><span>已用 ${data.actualCost?.toFixed(2) ?? "0.00"}</span><span>预计 ${data.estimatedCost.toFixed(2)}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#29302e]"><div className="h-full w-[28%] rounded-full bg-[#b8f500]"/></div></div> : null}</div>
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !border-2 !border-[#101413]" style={{ background: color }} />
    </div>
  );
}
