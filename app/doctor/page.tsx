import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import DoctorDashboardClient from "@/components/doctor/DoctorDashboardClient";

export default async function DoctorDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <DoctorDashboardClient
      userName={session.user.name ?? "Doctor"}
      userId={session.user.userId}
    />
  );
}
