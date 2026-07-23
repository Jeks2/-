"use client";

import { addEdge, Background, BackgroundVariant, Controls, MiniMap, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, type Connection } from "@xyflow/react";
import { CircleDollarSign, CloudUpload, FileText, Film, Image, Library, MessageSquareText, Palette, PanelRightClose, Play, Save, ScanLine, StickyNote, Upload, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { initialEdges, initialNodes } from "@/lib/demo-data";
import { createClient } from "@/lib/supabase/client";
import type { NodeKind, WorkflowNode, WorkflowNodeData } from "@/lib/types";
import { WorkflowNode as WorkflowNodeView } from "./workflow-node";

const nodeTypes = { workflow: WorkflowNodeView };
const library: { kind: NodeKind; label: string; icon: typeof FileText; cost: number }[] = [
  { kind: "textInput", label: "文本输入", icon: MessageSquareText, cost: 0 }, { kind: "scriptWriter", label: "脚本编写", icon: FileText, cost: .018 },
  { kind: "storyboard", label: "分镜脚本", icon: ScanLine, cost: .026 }, { kind: "styleGuide", label: "风格指南", icon: Palette, cost: .012 },
  { kind: "imagePrompt", label: "图像提示词", icon: FileText, cost: .02 }, { kind: "imageGeneration", label: "图像生成", icon: Image, cost: .24 },
  { kind: "imageToVideo", label: "图生视频", icon: Film, cost: 1.2 }, { kind: "output", label: "输出", icon: Upload, cost: 0 },
  { kind: "costEstimate", label: "成本估算", icon: CircleDollarSign, cost: 0 }, { kind: "note", label: "备注", icon: StickyNote, cost: 0 },
];

function defaultData(item: (typeof library)[number]): WorkflowNodeData {
  return { kind: item.kind, label: item.label, eyebrow: item.kind === "imageToVideo" ? "高成本" : "工作流节点", description: "点击节点，在右侧编辑", content: "在这里输入节点指令或创作信息。", status: "idle", estimatedCost: item.cost, provider: item.cost ? (item.kind.includes("image") ? "fal" : "openai") : undefined, model: item.cost ? (item.kind.includes("image") ? "fal-ai/mock" : "gpt-5.6-luna") : undefined };
}

function CanvasInner({ projectId }: { projectId: string }) {
  const storageKey = `frameforge-canvas-${projectId}-v1`;
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNode>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedId, setSelectedId] = useState<string | null>("script");
  const [saved, setSaved] = useState("已保存");
  const [runningAll, setRunningAll] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(true);
  const selected = nodes.find((node) => node.id === selectedId);
  const total = nodes.reduce((sum, node) => sum + node.data.estimatedCost, 0);
  const actual = nodes.reduce((sum, node) => sum + (node.data.actualCost ?? 0), 0);

  useEffect(() => {
    try { const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null"); if (stored?.nodes && stored?.edges) { setNodes(stored.nodes); setEdges(stored.edges); } } catch {}
    const supabase = createClient();
    if (supabase) supabase.from("canvases").select("nodes_json,edges_json").eq("project_id", projectId).maybeSingle().then(({ data }) => { if (data) { setNodes(data.nodes_json as WorkflowNode[]); setEdges(data.edges_json); } });
  }, [projectId, setEdges, setNodes, storageKey]);

  const onConnect = useCallback((connection: Connection) => setEdges((current) => addEdge({ ...connection, id: crypto.randomUUID() }, current)), [setEdges]);

  async function save() {
    setSaved("保存中…");
    localStorage.setItem(storageKey, JSON.stringify({ nodes, edges }));
    const supabase = createClient();
    if (supabase) await supabase.from("canvases").upsert({ project_id: projectId, nodes_json: nodes, edges_json: edges }, { onConflict: "project_id" });
    setSaved(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}`);
  }

  function addNode(item: (typeof library)[number]) {
    const id = crypto.randomUUID();
    setNodes((current) => [...current, { id, type: "workflow", position: { x: 250 + Math.random() * 650, y: 120 + Math.random() * 420 }, data: defaultData(item) }]);
    setSelectedId(id);
  }

  function updateSelected(patch: Partial<WorkflowNodeData>) {
    if (!selectedId) return;
    setNodes((current) => current.map((node) => node.id === selectedId ? { ...node, data: { ...node.data, ...patch } } : node));
  }

  async function runNode(id: string, confirmed = false) {
    const node = nodes.find((item) => item.id === id);
    if (!node) return false;
    const highCost = node.data.kind === "imageToVideo" || node.data.estimatedCost > 1;
    if (highCost && !confirmed && !window.confirm(`这是高成本操作，预计 $${node.data.estimatedCost.toFixed(2)}。确认继续？`)) return false;
    setNodes((current) => current.map((item) => item.id === id ? { ...item, data: { ...item.data, status: "running" } } : item));
    try {
      const parents = edges.filter((edge) => edge.target === id).map((edge) => nodes.find((item) => item.id === edge.source)?.data.output).filter(Boolean);
      const response = await fetch("/api/run-node", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ projectId, nodeId: id, kind: node.data.kind, label: node.data.label, provider: node.data.provider, model: node.data.model, input: [node.data.content, ...parents].join("\n\n"), estimatedCost: node.data.estimatedCost, confirmed: confirmed || highCost }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "运行失败");
      setNodes((current) => current.map((item) => item.id === id ? { ...item, data: { ...item.data, status: "complete", output: result.output, actualCost: result.actualCost ?? result.estimatedCost } } : item));
      return true;
    } catch (error) {
      setNodes((current) => current.map((item) => item.id === id ? { ...item, data: { ...item.data, status: "error", output: error instanceof Error ? error.message : "运行失败" } } : item));
      return false;
    }
  }

  async function runAll() {
    if (total > 2 && !window.confirm(`整个流程预计 $${total.toFixed(2)}，超过默认单次预算 $2.00。确认继续？`)) return;
    setRunningAll(true);
    for (const node of nodes) {
      if (["textInput", "note", "costEstimate", "output"].includes(node.data.kind)) continue;
      const ok = await runNode(node.id, true); if (!ok) break;
    }
    setRunningAll(false);
  }

  const miniMapColor = useCallback((node: WorkflowNode) => node.data.status === "complete" ? "#b8f500" : node.data.status === "blocked" ? "#ff735f" : "#5b6661", []);
  const title = projectId === "neon-city" ? "霓虹城市 / 01" : "AI 视频项目";
  const budgetPct = Math.min(100, (actual / 10) * 100);

  return (
    <div className="flex h-screen min-h-[620px] flex-col overflow-hidden bg-[#0c100f]">
      <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#29302f] bg-[#0e1211] px-4 lg:px-5">
        <div><h1 className="display text-lg font-semibold tracking-[-.025em]">{title}</h1><p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[#76807b]"><span className="h-1.5 w-1.5 rounded-full bg-[#b8f500]"/>{saved}</p></div>
        <div className="flex items-center gap-2.5"><div className="desktop-only w-48 rounded-lg border border-[#2e3533] bg-[#151918] px-3 py-2"><div className="flex justify-between text-[9px] text-[#88918d]"><span>今日预算</span><span>${actual.toFixed(2)} / $10.00</span></div><div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#2a312f]"><div className="h-full rounded-full bg-[#b8f500]" style={{ width: `${budgetPct}%` }}/></div></div><button onClick={save} className="rounded-lg border border-[#353d3a] p-2.5 text-[#aab2ae] hover:border-[#b8f500] hover:text-[#b8f500]" aria-label="保存画布"><Save size={17}/></button><button onClick={runAll} disabled={runningAll} className="flex items-center gap-2 rounded-lg bg-[#b8f500] px-4 py-2.5 text-sm font-semibold text-[#10130d] disabled:opacity-60"><Play size={15} fill="currentColor"/>{runningAll ? "运行中…" : "运行流程"}</button></div>
      </header>
      <div className="relative flex min-h-0 flex-1">
        {libraryOpen ? <aside className="desktop-only z-20 w-[188px] shrink-0 border-r border-[#29302f] bg-[#111514] p-3"><div className="mb-3 flex items-center justify-between px-1"><span className="text-[10px] uppercase tracking-[.16em] text-[#747e79]">节点库</span><button onClick={() => setLibraryOpen(false)} className="text-[#66706b] hover:text-white"><X size={14}/></button></div><div className="scrollbar h-[calc(100%-28px)] space-y-1 overflow-y-auto">{library.map((item) => <button key={item.kind} onClick={() => addNode(item)} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[11px] text-[#b8bfbc] hover:bg-[#202624] hover:text-white"><item.icon size={14} className={item.kind === "imageToVideo" ? "text-[#ff735f]" : "text-[#91a09a]"}/><span className="flex-1">{item.label}</span>{item.cost ? <span className="text-[8px] text-[#59635e]">${item.cost}</span> : null}</button>)}</div></aside> : <button onClick={() => setLibraryOpen(true)} className="desktop-only absolute left-3 top-3 z-30 rounded-lg border border-[#343c39] bg-[#151a19] p-2.5 text-[#b8f500]"><Library size={17}/></button>}
        <div className="subtle-grid min-w-0 flex-1"><ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onNodeClick={(_, node) => setSelectedId(node.id)} onPaneClick={() => setSelectedId(null)} defaultViewport={{ x: 8, y: 80, zoom: .62 }} minZoom={.25} maxZoom={1.5} deleteKeyCode={["Backspace", "Delete"]}><Background variant={BackgroundVariant.Dots} gap={18} size={.8} color="#27302d"/><Controls position="bottom-left"/><MiniMap position="bottom-right" nodeColor={miniMapColor} maskColor="rgba(10,14,13,.76)" pannable zoomable/></ReactFlow></div>
        <aside className={`absolute inset-y-0 right-0 z-30 w-[330px] border-l border-[#313836] bg-[#111514]/95 backdrop-blur-xl transition-transform lg:relative ${selected ? "translate-x-0" : "translate-x-full lg:hidden"}`}>
          {selected ? <div className="scrollbar h-full overflow-y-auto"><div className="flex items-center justify-between border-b border-[#2d3432] px-4 py-4"><div><p className="text-[10px] uppercase tracking-[.15em] text-[#77817c]">节点详情</p><h2 className="mt-1 display text-lg font-semibold">{selected.data.label}</h2></div><button onClick={() => setSelectedId(null)} className="text-[#737d78] hover:text-white"><PanelRightClose size={18}/></button></div><div className="space-y-5 p-4"><label className="block text-[10px] text-[#8b9490]">节点名称<input value={selected.data.label} onChange={(e) => updateSelected({ label: e.target.value })} className="mt-2 h-10 w-full rounded-lg border border-[#343b39] bg-[#0d1110] px-3 text-xs outline-none focus:border-[#b8f500]"/></label><label className="block text-[10px] text-[#8b9490]">指令 / 内容<textarea rows={7} value={selected.data.content} onChange={(e) => updateSelected({ content: e.target.value })} className="mt-2 w-full resize-none rounded-lg border border-[#343b39] bg-[#0d1110] p-3 text-xs leading-5 outline-none focus:border-[#b8f500]"/></label>{selected.data.provider ? <><label className="block text-[10px] text-[#8b9490]">Provider<select value={selected.data.provider} onChange={(e) => updateSelected({ provider: e.target.value })} className="mt-2 h-10 w-full rounded-lg border border-[#343b39] bg-[#0d1110] px-3 text-xs outline-none"><option value="openai">OpenAI</option><option value="gemini">Gemini</option><option value="fal">fal.ai</option><option value="wan">Wan</option><option value="kling">Kling（预留）</option><option value="openrouter">OpenRouter（预留）</option></select></label><div className="flex items-center justify-between rounded-lg border border-[#343b39] bg-[#151a19] px-3 py-2.5 text-[10px]"><span className="text-[#858e8a]">预计调用成本</span><span className="font-semibold text-[#b8f500]">${selected.data.estimatedCost.toFixed(3)}</span></div></> : null}{selected.data.output ? <div><p className="mb-2 text-[10px] text-[#8b9490]">运行结果</p><div className="max-h-52 overflow-auto whitespace-pre-wrap rounded-lg border border-[#30413a] bg-[#101814] p-3 text-[11px] leading-5 text-[#cbd2ce]">{selected.data.output}</div></div> : null}<button onClick={() => runNode(selected.id)} disabled={selected.data.status === "running"} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#b8f500] px-4 py-3 text-xs font-semibold text-[#10130d] disabled:opacity-50"><CloudUpload size={15}/>{selected.data.status === "running" ? "正在运行" : "运行此节点"}</button><button onClick={() => { if (window.confirm(`确认删除节点「${selected.data.label}」？`)) { setNodes((c) => c.filter((n) => n.id !== selected.id)); setEdges((c) => c.filter((e) => e.source !== selected.id && e.target !== selected.id)); setSelectedId(null); } }} className="w-full rounded-lg border border-[#5a2e29] px-4 py-2.5 text-xs text-[#ff8c7b] hover:bg-[#2a1714]">删除节点</button></div></div> : null}
        </aside>
      </div>
      <footer className="flex h-8 shrink-0 items-center justify-between border-t border-[#29302f] bg-[#0f1312] px-4 text-[10px] text-[#69736e]"><span>{nodes.length} 节点 · {edges.length} 连接</span><span>预计 ${total.toFixed(2)} · 已消耗 ${actual.toFixed(2)}</span></footer>
    </div>
  );
}

export function CanvasEditor({ projectId }: { projectId: string }) { return <ReactFlowProvider><CanvasInner projectId={projectId}/></ReactFlowProvider>; }
