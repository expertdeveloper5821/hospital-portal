import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import LabHistory from "@/components/lab/LabHistory";

export default async function LabHistoryPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <LabHistory />;
}
