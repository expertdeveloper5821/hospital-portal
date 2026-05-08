import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import HandoverClient from "@/components/nurse/handover/HandoverClient";

export default async function HandoverPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <HandoverClient nurseName={session.user.name ?? "Nurse"} />;
}
