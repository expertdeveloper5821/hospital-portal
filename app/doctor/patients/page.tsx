import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import PatientListClient from "@/components/doctor/patients/PatientListClient";

export default async function DoctorPatientsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <PatientListClient />;
}
