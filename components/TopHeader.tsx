"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UserRoleType } from "@/models/User";
import NotificationBell from "@/components/shared/NotificationBell";
import GlobalSearch from "@/components/admin/GlobalSearch";

// ── Role label + colour map ───────────────────────────────────────────────────

const ROLE_META: Record<
  UserRoleType,
  { label: string; className: string }
> = {
  SUPER_ADMIN:   { label: "Super Admin",   className: "bg-violet-100 text-violet-700 border-violet-200" },
  DOCTOR:        { label: "Doctor",        className: "bg-blue-100 text-blue-700 border-blue-200" },
  RECEPTIONIST:  { label: "Receptionist",  className: "bg-teal-100 text-teal-700 border-teal-200" },
  LAB_ASSISTANT: { label: "Lab Assistant", className: "bg-amber-100 text-amber-700 border-amber-200" },
  CHEMIST:       { label: "Chemist",       className: "bg-orange-100 text-orange-700 border-orange-200" },
  NURSE:         { label: "Nurse",         className: "bg-pink-100 text-pink-700 border-pink-200" },
  PATIENT:       { label: "Patient",       className: "bg-green-100 text-green-700 border-green-200" },
};

interface TopHeaderProps {
  name: string;
  role: UserRoleType;
  pageTitle?: string;
}

export default function TopHeader({ name, role, pageTitle }: TopHeaderProps) {
  const meta = ROLE_META[role];
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
      {/* Page title */}
      <div>
        {pageTitle && (
          <h2 className="text-lg font-semibold text-gray-900">{pageTitle}</h2>
        )}
      </div>

      {/* Right section */}
      <div className="flex items-center gap-3">
        {role === "SUPER_ADMIN" && <GlobalSearch />}
        <NotificationBell />

        {/* Divider */}
        <div className="w-px h-6 bg-gray-200" />

        {/* User info */}
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <span className="text-sm font-semibold text-primary">{initials}</span>
          </div>

          {/* Name + role */}
          <div className="hidden sm:flex flex-col leading-tight">
            <span className="text-sm font-medium text-gray-900 max-w-[140px] truncate">
              {name}
            </span>
            <span
              className={cn(
                "text-[10px] font-semibold px-1.5 py-0.5 rounded border w-fit mt-0.5",
                meta.className
              )}
            >
              {meta.label}
            </span>
          </div>

          {/* Logout */}
          <Button
            variant="ghost"
            size="sm"
            className="text-gray-500 hover:text-destructive gap-1.5"
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden md:inline">Sign out</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
