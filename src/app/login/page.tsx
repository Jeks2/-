"use client";

import { ArrowRight, Film, LockKeyhole, Mail } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState(params.get("reason") ?? "");
  const [busy, setBusy] = useState(false);
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === "true" && !isSupabaseConfigured();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const allowed = process.env.NEXT_PUBLIC_ALLOWED_USER_EMAIL?.toLowerCase();
    if (allowed && email.toLowerCase() !== allowed) {
      setMessage("这个邮箱不在允许列表中。");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    if (!supabase) {
      setMessage("Supabase 尚未配置。请使用 Demo 模式或补齐环境变量。");
      setBusy(false);
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setMessage(error ? error.message : "登录链接已发送，请检查邮箱。");
    setBusy(false);
  }

  return (
    <main className="relative grid min-h-screen overflow-hidden bg-[#0b0e0e] lg:grid-cols-[1.15fr_.85fr]">
      <section className="noise relative hidden min-h-screen border-r border-[#2a302f] p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3 text-lg font-semibold"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#b8f500] text-[#0b0e0e]"><Film size={19} /></span>FrameForge</div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="display max-w-xl text-6xl font-semibold leading-[1.04] tracking-[-.05em]">把灵感连接成<br/><span className="text-[#b8f500]">可以生成的镜头。</span></h1>
          <p className="mt-7 max-w-lg text-lg leading-8 text-[#98a19d]">从主题、脚本、分镜到关键帧与视频片段。一个人的私有 AI 视频创作控制室。</p>
          <div className="mt-12 h-64 rounded-2xl border border-[#2d3532] bg-[#101514] p-5 shadow-2xl">
            <div className="subtle-grid relative h-full overflow-hidden rounded-xl border border-[#242b29]">
              <div className="absolute left-[8%] top-[27%] w-36 rounded-xl border border-[#6f8d26] bg-[#161c19] p-3"><span className="text-[10px] text-[#b8f500]">输入</span><p className="mt-2 text-xs">霓虹城市夜景</p></div>
              <div className="absolute left-[40%] top-[18%] w-40 rounded-xl border border-[#7259a6] bg-[#16191b] p-3"><span className="text-[10px] text-[#a67cff]">脚本生成</span><p className="mt-2 text-xs">三幕 · 45 秒</p></div>
              <div className="absolute right-[5%] top-[48%] w-40 rounded-xl border border-[#327e89] bg-[#13191a] p-3"><span className="text-[10px] text-[#3fd8ee]">分镜</span><p className="mt-2 text-xs">6 个电影镜头</p></div>
              <svg className="absolute inset-0 h-full w-full" aria-hidden><path d="M170 90 C220 90 220 70 275 70 M435 90 C485 90 470 135 535 135" fill="none" stroke="#65706c" strokeWidth="1.5"/></svg>
            </div>
          </div>
        </div>
        <p className="text-xs text-[#68716d]">PRIVATE CREATIVE WORKSPACE · YOUR DATA, YOUR KEYS</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden"><span className="text-xl font-semibold">FrameForge</span></div>
          <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-xl border border-[#333a38] bg-[#151a19] text-[#b8f500]"><LockKeyhole size={21}/></div>
          <h2 className="display text-3xl font-semibold tracking-[-.035em]">进入私人工作台</h2>
          <p className="mt-3 text-sm leading-6 text-[#929b97]">仅允许预先配置的邮箱。我们会发送一次性登录链接，不开放注册。</p>
          {demo ? <a href="/workspace" className="mt-8 flex w-full items-center justify-between rounded-xl bg-[#b8f500] px-5 py-3.5 font-semibold text-[#10130d] transition hover:bg-[#c7ff20]">进入本地 Demo <ArrowRight size={18}/></a> : (
            <form onSubmit={submit} className="mt-8">
              <label className="text-xs font-medium text-[#c7ceca]">允许的邮箱</label>
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#343b39] bg-[#111615] px-4 focus-within:border-[#b8f500]"><Mail size={17} className="text-[#727c77]"/><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-[#59615e]"/></div>
              <button disabled={busy} className="mt-4 flex w-full items-center justify-between rounded-xl bg-[#b8f500] px-5 py-3.5 font-semibold text-[#10130d] disabled:opacity-50">{busy ? "发送中…" : "发送登录链接"}<ArrowRight size={18}/></button>
            </form>
          )}
          {message ? <p role="status" className="mt-4 rounded-lg border border-[#3a403f] bg-[#151918] px-3 py-2 text-sm text-[#c4cbc7]">{message}</p> : null}
          <p className="mt-8 text-xs leading-5 text-[#68716d]">API Key 只存在于服务端环境变量中，不会发送到浏览器。</p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
