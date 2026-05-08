"use client";

import { useSession } from "next-auth/react";
import type { UserRoleType } from "@/models/User";
import type { SessionUser } from "@/types";

export interface UseAuthReturn {
  user: SessionUser | null;
  role: UserRoleType | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export function useAuth(): UseAuthReturn {
  const { data: session, status } = useSession();

  const isLoading = status === "loading";

  if (!session?.user) {
    return { user: null, role: null, isLoading, isAuthenticated: false };
  }

  const user: SessionUser = {
    id: session.user.userId,
    userId: session.user.userId,
    name: session.user.name ?? "",
    email: session.user.email ?? "",
    role: session.user.role,
    image: session.user.image ?? undefined,
  };

  return {
    user,
    role: session.user.role,
    isLoading,
    isAuthenticated: true,
  };
}
