import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import NurseDashboardClient from "@/components/nurse/NurseDashboardClient";

export default async function NurseDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <NurseDashboardClient nurseName={session.user.name ?? "Nurse"} />;
}
