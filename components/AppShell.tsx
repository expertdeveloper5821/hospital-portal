import Sidebar from "@/components/Sidebar";
import TopHeader from "@/components/TopHeader";
import type { UserRoleType } from "@/models/User";

interface AppShellProps {
  children: React.ReactNode;
  role: UserRoleType;
  name: string;
  pageTitle?: string;
}

/**
 * Full-screen two-column shell: fixed sidebar left, scrollable content right.
 * Use this in every role-specific layout.tsx instead of composing sidebar/header manually.
 */
export default function AppShell({ children, role, name, pageTitle }: AppShellProps) {
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar role={role} />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopHeader name={name} role={role} pageTitle={pageTitle} />

        <main className="flex-1 overflow-y-auto">
          <div className="p-6 lg:p-8 max-w-screen-2xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
