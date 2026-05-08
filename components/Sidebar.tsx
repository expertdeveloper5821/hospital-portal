"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  LayoutDashboard,
  Users,
  CalendarDays,
  Stethoscope,
  FlaskConical,
  Pill,
  BedDouble,
  FileText,
  Receipt,
  Building2,
  UserCog,
  ScrollText,
  HeartPulse,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRoleType } from "@/models/User";

// ── Nav definitions per role ──────────────────────────────────────────────────

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_MAP: Record<UserRoleType, NavItem[]> = {
  SUPER_ADMIN: [
    { href: "/admin",              label: "Overview",       icon: LayoutDashboard },
    { href: "/admin/doctors",      label: "Doctors",        icon: Stethoscope },
    { href: "/admin/patients",     label: "Patients",       icon: Users },
    { href: "/admin/departments",  label: "Departments",    icon: Building2 },
    { href: "/admin/appointments", label: "Appointments",   icon: CalendarDays },
    { href: "/admin/lab",          label: "Lab Tests",      icon: FlaskConical },
    { href: "/admin/pharmacy",     label: "Pharmacy",       icon: Pill },
    { href: "/admin/beds",         label: "Bed Management", icon: BedDouble },
    { href: "/admin/bills",        label: "Billing",        icon: Receipt },
    { href: "/admin/users",        label: "Users",          icon: UserCog },
    { href: "/admin/audit-log",    label: "Audit Log",      icon: ScrollText },
    { href: "/admin/settings",     label: "Settings",       icon: Settings },
  ],
  DOCTOR: [
    { href: "/doctor",               label: "Dashboard",      icon: LayoutDashboard },
    { href: "/doctor/appointments",  label: "Appointments",   icon: CalendarDays },
    { href: "/doctor/patients",      label: "My Patients",    icon: Users },
    { href: "/doctor/prescriptions", label: "Prescriptions",  icon: FileText },
    { href: "/doctor/lab",           label: "Lab Orders",     icon: FlaskConical },
    { href: "/doctor/records",       label: "Medical Records",icon: HeartPulse },
  ],
  RECEPTIONIST: [
    { href: "/reception",               label: "Dashboard",    icon: LayoutDashboard },
    { href: "/reception/patients",      label: "Patients",     icon: Users },
    { href: "/reception/appointments",  label: "Appointments", icon: CalendarDays },
    { href: "/reception/bills",         label: "Billing",      icon: Receipt },
    { href: "/reception/beds",          label: "Beds",         icon: BedDouble },
  ],
  LAB_ASSISTANT: [
    { href: "/lab",       label: "Dashboard",  icon: LayoutDashboard },
    { href: "/lab/tests", label: "Lab Tests",  icon: FlaskConical },
  ],
  CHEMIST: [
    { href: "/pharmacy",               label: "Dashboard",    icon: LayoutDashboard },
    { href: "/pharmacy/medicines",     label: "Medicines",    icon: Pill },
    { href: "/pharmacy/prescriptions", label: "Prescriptions",icon: FileText },
  ],
  NURSE: [
    { href: "/nurse",          label: "Dashboard", icon: LayoutDashboard },
    { href: "/nurse/patients", label: "Patients",  icon: Users },
    { href: "/nurse/beds",     label: "Beds",      icon: BedDouble },
    { href: "/nurse/vitals",   label: "Vitals",    icon: HeartPulse },
  ],
  PATIENT: [
    { href: "/patient",               label: "My Dashboard",   icon: LayoutDashboard },
    { href: "/patient/appointments",  label: "Appointments",   icon: CalendarDays },
    { href: "/patient/prescriptions", label: "Prescriptions",  icon: FileText },
    { href: "/patient/lab",           label: "Lab Results",    icon: FlaskConical },
    { href: "/patient/bills",         label: "My Bills",       icon: Receipt },
  ],
};

// ── Component ─────────────────────────────────────────────────────────────────

interface SidebarProps {
  role: UserRoleType;
}

export default function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const navItems = NAV_MAP[role] ?? [];

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-gray-200 flex flex-col h-full overflow-y-auto">
      {/* Brand */}
      <div className="h-16 flex items-center gap-3 px-5 border-b border-gray-200 shrink-0">
        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
          <Activity className="w-4 h-4 text-white" />
        </div>
        <div className="leading-tight">
          <p className="font-bold text-gray-900 text-sm">Hospital Portal</p>
          <p className="text-[10px] text-muted-foreground">Management System</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-0.5">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive =
            pathname === href || (href !== "/" && pathname.startsWith(href + "/"));

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-100",
                isActive
                  ? "bg-primary text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <Icon
                className={cn(
                  "w-4 h-4 shrink-0",
                  isActive ? "text-white" : "text-gray-400"
                )}
              />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom divider */}
      <div className="h-px bg-gray-100 mx-4" />
      <div className="h-4" />
    </aside>
  );
}
