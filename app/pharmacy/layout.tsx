import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import { UserRole } from "@/models/User";

export default async function PharmacyLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== UserRole.CHEMIST) redirect("/unauthorized");
  return (
    <AppShell role="CHEMIST" name={session.user.name ?? "Chemist"}>
      {children}
    </AppShell>
  );
}
