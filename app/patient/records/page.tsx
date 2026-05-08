import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import RecordsClient from "@/components/patient/records/RecordsClient";

export default async function RecordsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <RecordsClient />;
}
