import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import { UserRole } from "@/models/User";

export default async function DoctorLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== UserRole.DOCTOR) redirect("/unauthorized");
  return (
    <AppShell role="DOCTOR" name={session.user.name ?? "Doctor"}>
      {children}
    </AppShell>
  );
}
