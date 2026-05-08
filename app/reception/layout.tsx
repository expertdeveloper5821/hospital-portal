import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import { UserRole } from "@/models/User";

export default async function ReceptionLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== UserRole.RECEPTIONIST) redirect("/unauthorized");
  return (
    <AppShell role="RECEPTIONIST" name={session.user.name ?? "Receptionist"}>
      {children}
    </AppShell>
  );
}
