import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import InventoryClient from "@/components/pharmacy/inventory/InventoryClient";

export default async function PharmacyInventoryPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <InventoryClient />;
}
