import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import PharmacyReports from "@/components/pharmacy/reports/PharmacyReports";

export default async function PharmacyReportsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <PharmacyReports />;
}
