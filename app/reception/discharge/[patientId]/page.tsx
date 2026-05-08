import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import DischargeClient from "@/components/reception/discharge/DischargeClient";

export default async function DischargePage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { patientId } = await params;
  return <DischargeClient patientId={patientId} />;
}
