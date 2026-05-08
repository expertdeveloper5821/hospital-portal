import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import { UserRole } from "@/models/User";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== UserRole.SUPER_ADMIN) redirect("/unauthorized");
  return (
    <AppShell role="SUPER_ADMIN" name={session.user.name ?? "Admin"}>
      {children}
    </AppShell>
  );
}
