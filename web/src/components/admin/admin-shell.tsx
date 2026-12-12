import type { ReactNode } from "react";
import { AdminSidebar } from "./admin-sidebar";
import { AdminHeader } from "./admin-header";
import { AdminFooter } from "./admin-footer";

interface AdminShellProps {
  children: ReactNode;
  email: string;
}

export function AdminShell({ children, email }: AdminShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar email={email} />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <AdminHeader />

        <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 sm:py-10">
          {children}
        </main>

        <AdminFooter />
      </div>
    </div>
  );
}
