import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ReceptionAppointmentsClient from "@/components/reception/ReceptionAppointmentsClient";

export default async function ReceptionAppointmentsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <ReceptionAppointmentsClient />;
}
