"use client";

import { Clapperboard, FolderKanban, History, Settings, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/workspace", label: "项目", icon: FolderKanban, exact: true },
  { href: "/workspace/projects/neon-city", label: "画布", icon: Clapperboard },
  { href: "/workspace/history", label: "运行记录", icon: History },
  { href: "/workspace/settings", label: "设置", icon: Settings },
];

export function AppShell({ children, email }: { children: React.ReactNode; email: string }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-[#0b0e0e] text-[#f3f5ee]">
      <aside className="desktop-only fixed inset-y-0 left-0 z-40 flex w-[92px] flex-col border-r border-[#29302f] bg-[#0d1110]">
        <Link href="/workspace" className="flex h-20 items-center justify-center border-b border-[#29302f]" aria-label="FrameForge 首页">
          <span className="flex h-10 w-10 -skew-x-6 items-center justify-center rounded-[10px] bg-[#b8f500] text-[#0b0e0e] shadow-[0_0_24px_rgba(184,245,0,.08)]">
            <Sparkles size={20} strokeWidth={2.5} />
          </span>
        </Link>
        <nav className="mt-5 flex flex-1 flex-col gap-2 px-2">
          {items.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href} className={`relative flex flex-col items-center gap-1.5 rounded-xl px-1 py-3 text-[11px] transition ${active ? "bg-[#1a201e] text-[#b8f500]" : "text-[#8f9894] hover:bg-[#151a19] hover:text-white"}`}>
                {active ? <span className="absolute -left-2 top-3 h-8 w-0.5 rounded-full bg-[#b8f500]" /> : null}
                <Icon size={19} strokeWidth={1.8} />{label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[#29302f] p-3">
          <div title={email} className="mx-auto flex h-9 w-9 items-center justify-center rounded-full border border-[#3b4441] bg-[#202624] text-xs font-semibold text-[#b8f500]">AI</div>
        </div>
      </aside>
      <main className="min-h-screen pb-16 md:pb-0 md:pl-[92px]">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-4 border-t border-[#29302f] bg-[#0d1110]/95 backdrop-blur-xl md:hidden">
        {items.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return <Link key={href} href={href} className={`flex flex-col items-center justify-center gap-1 text-[10px] ${active ? "text-[#b8f500]" : "text-[#7f8984]"}`}><Icon size={18}/>{label}</Link>;
        })}
      </nav>
    </div>
  );
}
