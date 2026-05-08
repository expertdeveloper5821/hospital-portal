import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import { UserRole } from "@/models/User";

export default async function LabLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== UserRole.LAB_ASSISTANT) redirect("/unauthorized");
  return (
    <AppShell role="LAB_ASSISTANT" name={session.user.name ?? "Lab Assistant"}>
      {children}
    </AppShell>
  );
}
