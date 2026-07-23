"use client";

import { CheckCircle2, ChevronRight, Clock3, Search, TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import { demoRuns } from "@/lib/demo-data";
import { createClient } from "@/lib/supabase/client";
import type { RunRecord } from "@/lib/types";

export function RunHistory() {
  const [runs, setRuns] = useState<RunRecord[]>(demoRuns);
  const [selected, setSelected] = useState<RunRecord | null>(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    supabase.from("model_calls").select("id,provider,model,status,input_json,output_json,estimated_cost,actual_cost,created_at,runs!inner(project_id)").order("created_at", { ascending: false }).then(({ data }) => {
      if (data?.length) setRuns(data.map((row: Record<string, unknown>) => ({ id: String(row.id), project_id: String((row.runs as { project_id: string }).project_id), node_label: "模型调用", provider: String(row.provider), model: String(row.model), status: row.status === "completed" ? "completed" : "failed", input: JSON.stringify(row.input_json, null, 2), output: JSON.stringify(row.output_json, null, 2), estimated_cost: Number(row.estimated_cost), actual_cost: row.actual_cost == null ? null : Number(row.actual_cost), created_at: String(row.created_at) })));
    });
  }, []);
  const filtered = runs.filter((run) => `${run.node_label} ${run.provider} ${run.model}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="mx-auto max-w-[1260px] px-6 py-8 lg:px-10 lg:py-10">
      <header className="border-b border-[#29302f] pb-8"><p className="mb-2 text-xs uppercase tracking-[.18em] text-[#7e8984]">Audit trail</p><h1 className="display text-4xl font-semibold tracking-[-.045em]">运行记录</h1><p className="mt-3 text-sm text-[#8f9894]">每次模型调用、成本与失败原因都留有记录。</p></header>
      <div className="mt-7 flex items-center gap-3 rounded-xl border border-[#2d3432] bg-[#101413] px-4 sm:max-w-sm"><Search size={17} className="text-[#68716d]"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索节点、模型或供应商" className="h-11 flex-1 bg-transparent text-sm outline-none"/></div>
      <div className="scrollbar mt-7 overflow-x-auto border-y border-[#29302f]"><table className="w-full min-w-[800px] text-left"><thead><tr className="text-[10px] uppercase tracking-[.14em] text-[#68716d]"><th className="px-3 py-4 font-medium">状态 / 节点</th><th className="px-3 py-4 font-medium">Provider / 模型</th><th className="px-3 py-4 font-medium">时间</th><th className="px-3 py-4 text-right font-medium">预计</th><th className="px-3 py-4 text-right font-medium">实际</th><th className="w-10"/></tr></thead><tbody className="divide-y divide-[#29302f]">{filtered.map((run) => <tr key={run.id} onClick={() => setSelected(run)} className="cursor-pointer text-sm hover:bg-[#111615]"><td className="px-3 py-5"><div className="flex items-center gap-3">{run.status === "completed" ? <CheckCircle2 size={17} className="text-[#b8f500]"/> : <TriangleAlert size={17} className="text-[#ff735f]"/>}<div><p className="font-medium">{run.node_label}</p><p className="mt-1 text-[10px] text-[#6e7873]">{run.status}</p></div></div></td><td className="px-3 py-5"><p>{run.provider}</p><p className="mt-1 text-xs text-[#757f7a]">{run.model}</p></td><td className="px-3 py-5 text-xs text-[#929b97]"><span className="flex items-center gap-1.5"><Clock3 size={12}/>{new Date(run.created_at).toLocaleString("zh-CN")}</span></td><td className="px-3 py-5 text-right tabular-nums text-[#a7b0ac]">${run.estimated_cost.toFixed(3)}</td><td className="px-3 py-5 text-right tabular-nums text-[#dce2df]">{run.actual_cost == null ? "—" : `$${run.actual_cost.toFixed(3)}`}</td><td><ChevronRight size={15} className="text-[#626b67]"/></td></tr>)}</tbody></table></div>
      {selected ? <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm" onClick={() => setSelected(null)}><aside className="scrollbar h-full w-full max-w-xl overflow-y-auto border-l border-[#343c39] bg-[#111515] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}><div className="flex items-start justify-between"><div><p className="text-[10px] uppercase tracking-[.15em] text-[#76807b]">调用详情</p><h2 className="mt-2 display text-2xl font-semibold">{selected.node_label}</h2></div><button onClick={() => setSelected(null)} className="text-[#737d78] hover:text-white"><X size={20}/></button></div><dl className="mt-8 grid grid-cols-2 gap-4 text-xs"><div className="rounded-lg border border-[#2e3533] p-3"><dt className="text-[#747e79]">Provider</dt><dd className="mt-2">{selected.provider}</dd></div><div className="rounded-lg border border-[#2e3533] p-3"><dt className="text-[#747e79]">模型</dt><dd className="mt-2">{selected.model}</dd></div><div className="rounded-lg border border-[#2e3533] p-3"><dt className="text-[#747e79]">预计费用</dt><dd className="mt-2 text-[#b8f500]">${selected.estimated_cost.toFixed(4)}</dd></div><div className="rounded-lg border border-[#2e3533] p-3"><dt className="text-[#747e79]">实际费用</dt><dd className="mt-2">{selected.actual_cost == null ? "未产生" : `$${selected.actual_cost.toFixed(4)}`}</dd></div></dl><h3 className="mt-8 text-xs text-[#8e9793]">输入</h3><pre className="mt-2 whitespace-pre-wrap rounded-xl border border-[#2e3533] bg-[#0d1110] p-4 text-xs leading-6 text-[#b9c1bd]">{selected.input}</pre><h3 className="mt-6 text-xs text-[#8e9793]">输出</h3><pre className="mt-2 whitespace-pre-wrap rounded-xl border border-[#2e3533] bg-[#0d1110] p-4 text-xs leading-6 text-[#b9c1bd]">{selected.output}</pre></aside></div> : null}
    </div>
  );
}
