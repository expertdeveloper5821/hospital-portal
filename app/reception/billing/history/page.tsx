import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import BillHistory from "@/components/reception/billing/BillHistory";

export default async function BillingHistoryPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <BillHistory />;
}
