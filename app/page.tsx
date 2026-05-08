import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { UserRoleType } from "@/models/User";

const ROLE_HOME: Record<UserRoleType, string> = {
  SUPER_ADMIN:   "/admin",
  DOCTOR:        "/doctor",
  RECEPTIONIST:  "/reception",
  LAB_ASSISTANT: "/lab",
  CHEMIST:       "/pharmacy",
  NURSE:         "/nurse",
  PATIENT:       "/patient",
};

export default async function HomePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const home = ROLE_HOME[session.user.role as UserRoleType] ?? "/dashboard";
  redirect(home);
}
