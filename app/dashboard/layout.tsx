import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import type { UserRoleType } from "@/models/User";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <AppShell
      role={session.user.role as UserRoleType}
      name={session.user.name ?? "User"}
    >
      {children}
    </AppShell>
  );
}
