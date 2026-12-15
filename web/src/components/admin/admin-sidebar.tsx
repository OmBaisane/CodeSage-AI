"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { usePathname } from "next/navigation";
import { adminNavigation, isAdminRouteActive } from "./admin-navigation";

interface AdminSidebarProps {
  email: string;
  mobileOpen: boolean;
  onClose: () => void;
}

export function AdminSidebar({
  email,
  mobileOpen,
  onClose,
}: AdminSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Admin sidebar"
      className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-200 lg:translate-x-0 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="flex h-16 shrink-0 items-center border-b border-border px-6">
        <Link
          href="/"
          onClick={onClose}
          className="text-xl font-bold tracking-tight"
        >
          CodeSage <span className="text-primary">AI</span>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">
          Administration
        </p>

        <nav aria-label="Admin navigation" className="mt-4 space-y-1">
          {adminNavigation.map((item) => {
            const active = isAdminRouteActive(pathname, item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={`group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-3 text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-primary-subtle text-primary shadow-sm"
                    : "text-muted hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                {active && (
                  <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" />
                )}

                <Icon
                  size={18}
                  strokeWidth={active ? 2.3 : 1.8}
                  className="shrink-0"
                  aria-hidden="true"
                />

                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="shrink-0 border-t border-border p-5">
        <div className="mb-4 min-w-0">
          <p className="truncate text-sm font-medium">{email}</p>
          <p className="mt-1 text-xs text-muted">Administrator</p>
        </div>

        <Link
          href="/dashboard"
          onClick={onClose}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted transition-colors duration-200 hover:bg-surface-muted hover:text-foreground"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Developer workspace
        </Link>
      </div>
    </aside>
  );
}
