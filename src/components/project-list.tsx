"use client";

import { ArrowUpRight, Clock3, Film, Plus, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { demoProjects } from "@/lib/demo-data";
import { createClient } from "@/lib/supabase/client";
import type { Project } from "@/lib/types";

const KEY = "frameforge-projects-v1";

function loadLocal() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Project[] | null; } catch { return null; }
}

export function ProjectList() {
  const [projects, setProjects] = useState<Project[]>(demoProjects);
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    const local = loadLocal();
    if (local) queueMicrotask(() => setProjects(local));
    const supabase = createClient();
    if (supabase) supabase.from("projects").select("id,title,description,created_at,updated_at").order("updated_at", { ascending: false }).then(({ data }) => { if (data?.length) setProjects(data); });
  }, []);

  function persist(next: Project[]) {
    setProjects(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  }

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "未命名项目");
    const description = String(form.get("description") || "");
    const supabase = createClient();
    if (supabase) {
      const { data: user } = await supabase.auth.getUser();
      const { data } = await supabase.from("projects").insert({ title, description, user_id: user.user?.id }).select("id,title,description,created_at,updated_at").single();
      if (data) persist([data, ...projects]);
    } else {
      const item: Project = { id: crypto.randomUUID(), title, description, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      persist([item, ...projects]);
    }
    setShowCreate(false);
  }

  async function remove(project: Project) {
    if (!window.confirm(`确认删除「${project.title}」？关联画布、运行和素材也会删除，此操作不可撤销。`)) return;
    const supabase = createClient();
    if (supabase) await supabase.from("projects").delete().eq("id", project.id);
    persist(projects.filter((item) => item.id !== project.id));
  }

  const visible = projects.filter((item) => `${item.title} ${item.description}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <div className="mx-auto max-w-[1260px] px-6 py-8 lg:px-10 lg:py-10">
        <header className="flex flex-col justify-between gap-6 border-b border-[#29302f] pb-8 sm:flex-row sm:items-end">
          <div><p className="mb-2 text-xs uppercase tracking-[.18em] text-[#7e8984]">Private studio</p><h1 className="display text-4xl font-semibold tracking-[-.045em]">你的 AI 视频项目</h1><p className="mt-3 text-sm text-[#8f9894]">从主题到可剪辑素材，保留每一次创作决策。</p></div>
          <button onClick={() => setShowCreate(true)} className="flex items-center justify-center gap-2 rounded-xl bg-[#b8f500] px-5 py-3 text-sm font-semibold text-[#10130d] transition hover:bg-[#c7ff20]"><Plus size={17}/>新建项目</button>
        </header>
        <div className="mt-7 flex items-center gap-3 rounded-xl border border-[#2d3432] bg-[#101413] px-4 sm:max-w-sm"><Search size={17} className="text-[#68716d]"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索项目" className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-[#59615e]"/></div>
        <div className="mt-8 divide-y divide-[#29302f] border-y border-[#29302f]">
          {visible.map((project, index) => (
            <article key={project.id} className="group grid gap-5 py-6 transition sm:grid-cols-[56px_1fr_auto] sm:items-center sm:px-3 hover:bg-[#101413]">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl border ${index % 2 ? "border-[#6c5830] bg-[#211d14] text-[#ffc75f]" : "border-[#42662c] bg-[#172014] text-[#b8f500]"}`}><Film size={20}/></div>
              <div><Link href={`/workspace/projects/${project.id}`} className="display text-lg font-semibold hover:text-[#b8f500]">{project.title}</Link><p className="mt-1 text-sm text-[#8f9894]">{project.description || "尚未添加项目描述"}</p><p className="mt-2 flex items-center gap-1.5 text-xs text-[#626b67]"><Clock3 size={12}/>更新于 {new Date(project.updated_at).toLocaleString("zh-CN")}</p></div>
              <div className="flex items-center gap-2"><button onClick={() => remove(project)} aria-label={`删除 ${project.title}`} className="rounded-lg p-2 text-[#717a76] hover:bg-[#2a1714] hover:text-[#ff735f]"><Trash2 size={16}/></button><Link href={`/workspace/projects/${project.id}`} className="flex items-center gap-2 rounded-lg border border-[#37403d] px-4 py-2 text-sm hover:border-[#b8f500] hover:text-[#b8f500]">打开画布<ArrowUpRight size={15}/></Link></div>
            </article>
          ))}
          {visible.length === 0 ? <p className="py-16 text-center text-sm text-[#737c78]">没有匹配的项目。</p> : null}
        </div>
      </div>
      {showCreate ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"><form onSubmit={createProject} className="w-full max-w-md rounded-2xl border border-[#343c39] bg-[#111515] p-6 shadow-2xl"><div className="flex items-center justify-between"><h2 className="display text-xl font-semibold">新建视频项目</h2><button type="button" onClick={() => setShowCreate(false)} className="text-[#7c8581] hover:text-white"><X size={19}/></button></div><label className="mt-7 block text-xs text-[#aeb6b2]">项目名称<input name="title" required autoFocus placeholder="例如：山海之间 / 01" className="mt-2 h-11 w-full rounded-lg border border-[#343b39] bg-[#0c100f] px-3 text-sm outline-none focus:border-[#b8f500]"/></label><label className="mt-4 block text-xs text-[#aeb6b2]">创意简述<textarea name="description" rows={3} placeholder="一句话说明作品方向" className="mt-2 w-full resize-none rounded-lg border border-[#343b39] bg-[#0c100f] p-3 text-sm outline-none focus:border-[#b8f500]"/></label><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setShowCreate(false)} className="rounded-lg px-4 py-2 text-sm text-[#a4aca8] hover:bg-[#1c2220]">取消</button><button className="rounded-lg bg-[#b8f500] px-5 py-2 text-sm font-semibold text-[#0c100d]">创建并打开</button></div></form></div> : null}
    </>
  );
}
