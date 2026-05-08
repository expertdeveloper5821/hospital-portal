import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import PatientDashboardClient from "@/components/patient/PatientDashboardClient";

export default async function PatientDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <PatientDashboardClient patientName={session.user.name ?? "Patient"} />;
}
