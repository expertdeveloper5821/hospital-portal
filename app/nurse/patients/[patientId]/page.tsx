import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import PatientCareClient from "@/components/nurse/patients/PatientCareClient";

export default async function PatientCarePage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { patientId } = await params;
  return <PatientCareClient patientId={patientId} nurseId={session.user.userId} />;
}
