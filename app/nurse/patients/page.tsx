import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import NursePatientsClient from "@/components/nurse/patients/NursePatientsClient";

export default async function NursePatientsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <NursePatientsClient />;
}
