import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import LabDashboardClient from "@/components/lab/LabDashboardClient";

export default async function LabDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <LabDashboardClient />;
}
