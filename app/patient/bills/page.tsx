import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import BillsClient from "@/components/patient/bills/BillsClient";

export default async function BillsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <BillsClient patientName={session.user.name ?? "Patient"} />;
}
