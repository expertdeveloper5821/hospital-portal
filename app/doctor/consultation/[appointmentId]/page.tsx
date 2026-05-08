import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ConsultationClient from "@/components/doctor/ConsultationClient";

export default async function ConsultationPage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { appointmentId } = await params;

  return (
    <ConsultationClient
      appointmentId={appointmentId}
      userName={session.user.name ?? ""}
    />
  );
}
