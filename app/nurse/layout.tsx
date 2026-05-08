import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import { UserRole } from "@/models/User";

export default async function NurseLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== UserRole.NURSE) redirect("/unauthorized");
  return (
    <AppShell role="NURSE" name={session.user.name ?? "Nurse"}>
      {children}
    </AppShell>
  );
}
