"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminNavigation, isAdminRouteActive } from "./admin-navigation";

interface AdminSidebarProps {
  email: string;
}

export function AdminSidebar({ email }: AdminSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
      <div className="flex h-16 items-center border-b border-border px-6">
        <Link href="/" className="text-xl font-bold tracking-tight">
          CodeSage <span className="text-primary">AI</span>
        </Link>
      </div>

      <div className="px-5 pt-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">
          Administration
        </p>

        <nav className="mt-4 space-y-1">
          {adminNavigation.map((item) => {
            const active = isAdminRouteActive(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary-subtle text-primary"
                    : "text-muted hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto border-t border-border p-5">
        <div className="mb-4 min-w-0">
          <p className="truncate text-sm font-medium">{email}</p>
          <p className="mt-1 text-xs text-muted">Administrator</p>
        </div>

        <Link
          href="/dashboard"
          className="block rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
        >
          ← Developer workspace
        </Link>
      </div>
    </aside>
  );
}
