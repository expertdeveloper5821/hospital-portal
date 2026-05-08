import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import { UserRole } from "@/models/User";

export default async function PatientLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== UserRole.PATIENT) redirect("/unauthorized");
  return (
    <AppShell role="PATIENT" name={session.user.name ?? "Patient"}>
      {children}
    </AppShell>
  );
}
