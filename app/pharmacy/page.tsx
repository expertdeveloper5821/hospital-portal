import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import PharmacyDashboardClient from "@/components/pharmacy/PharmacyDashboardClient";

export default async function PharmacyDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <PharmacyDashboardClient />;
}
