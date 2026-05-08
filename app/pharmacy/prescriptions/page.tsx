import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import PrescriptionQueue from "@/components/pharmacy/prescriptions/PrescriptionQueue";

export default async function PharmacyPrescriptionsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <PrescriptionQueue />;
}
