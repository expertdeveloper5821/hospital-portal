import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import BillingClient from "@/components/reception/billing/BillingClient";

export default async function BillingPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <BillingClient />;
}
