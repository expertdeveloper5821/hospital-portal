"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface RoleGuardProps {
  roles: string[];
  children: React.ReactNode;
  redirectTo?: string;
}

export default function RoleGuard({ roles, children, redirectTo = "/unauthorized" }: RoleGuardProps) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) { router.replace("/login"); return; }
    if (!roles.includes(session.user.role as string)) { router.replace(redirectTo); }
  }, [status, session, roles, redirectTo, router]);

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
      </div>
    );
  }

  if (!session?.user || !roles.includes(session.user.role as string)) {
    return null;
  }

  return <>{children}</>;
}
