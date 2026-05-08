import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ProfileClient from "@/components/patient/profile/ProfileClient";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <ProfileClient />;
}
