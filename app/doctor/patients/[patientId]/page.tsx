import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import PatientDetailClient from "@/components/doctor/patients/PatientDetailClient";

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { patientId } = await params;
  return <PatientDetailClient patientId={patientId} />;
}
