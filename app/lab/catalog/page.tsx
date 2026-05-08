import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import LabCatalog from "@/components/lab/LabCatalog";

export default async function LabCatalogPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <LabCatalog />;
}
