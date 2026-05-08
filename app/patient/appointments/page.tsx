import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import AppointmentsClient from "@/components/patient/AppointmentsClient";

export default async function AppointmentsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <AppointmentsClient />;
}
