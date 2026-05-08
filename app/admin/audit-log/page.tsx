import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import AuditLogClient from "@/components/admin/audit/AuditLogClient";

export default async function AuditLogPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/unauthorized");
  return <AuditLogClient />;
}
