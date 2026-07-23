import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireAllowedUser } from "@/lib/auth";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const auth = await requireAllowedUser();
  if (!auth.allowed) redirect(`/login?reason=${encodeURIComponent(auth.reason)}`);
  return <AppShell email={auth.email}>{children}</AppShell>;
}
