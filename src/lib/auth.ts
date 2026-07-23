import { createClient } from "./supabase/server";

export type AuthResult = { allowed: true; userId: string; email: string } | { allowed: false; reason: string };

export async function requireAllowedUser(): Promise<AuthResult> {
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const supabase = await createClient();
  if (!supabase && demo) return { allowed: true, userId: "demo-user", email: "demo@frameforge.local" };
  if (!supabase) return { allowed: false, reason: "Supabase 未配置" };

  const { data, error } = await supabase.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  const allowed = process.env.ALLOWED_USER_EMAIL?.toLowerCase();
  if (error || !data.user || !email) return { allowed: false, reason: "未登录" };
  if (!allowed || email !== allowed) return { allowed: false, reason: "该邮箱无权访问" };
  return { allowed: true, userId: data.user.id, email };
}
