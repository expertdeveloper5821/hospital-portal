import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ReceptionDashboardClient from "@/components/reception/ReceptionDashboardClient";

export default async function ReceptionDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <ReceptionDashboardClient userName={session.user.name ?? "Receptionist"} />;
}
