import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ReceptionPatientsClient from "@/components/reception/ReceptionPatientsClient";

export default async function ReceptionPatientsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <ReceptionPatientsClient />;
}
