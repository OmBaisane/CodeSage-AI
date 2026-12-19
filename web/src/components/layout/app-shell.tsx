"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { DashboardIcon } from "@/components/dashboard/dashboard-icon";

interface AppShellProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  projectCount?: number;
  actions?: ReactNode;
  contentClassName?: string;
}

const navigation = [
  { label: "Overview", href: "/dashboard", icon: "grid" as const },
  { label: "Projects", href: "/projects", icon: "folder" as const },
  { label: "Settings", href: "/settings", icon: "settings" as const },
];

export function AppShell({
  children,
  title,
  subtitle,
  projectCount,
  actions,
  contentClassName = "mx-auto w-full max-w-375 px-5 py-8 sm:px-8 sm:py-10 lg:px-10",
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      router.replace("/login");
    } catch {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        {mobileOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen lg:translate-x-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-19 shrink-0 items-center gap-3 border-b border-border px-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/25">
              <DashboardIcon name="code" size={21} />
            </div>

            <div>
              <p className="text-[17px] font-bold tracking-tight">
                CodeSage <span className="text-primary">AI</span>
              </p>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                Developer platform
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-7">
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              Workspace
            </p>

            <nav className="space-y-1">
              {navigation.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href === "/projects" &&
                    pathname.startsWith("/projects/"));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all ${
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted hover:bg-surface-elevated hover:text-foreground"
                    }`}
                  >
                    <DashboardIcon name={item.icon} size={18} />
                    {item.label}

                    {item.label === "Projects" &&
                      projectCount !== undefined && (
                        <span className="ml-auto text-xs text-muted">
                          {projectCount}
                        </span>
                      )}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-10 rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <DashboardIcon name="spark" />
              </div>

              <h3 className="mt-4 text-sm font-semibold">
                AI-powered code intelligence
              </h3>

              <p className="mt-2 text-xs leading-5 text-muted">
                Analyze your codebase and discover potential issues with AI.
              </p>
            </div>
          </div>

          <div className="shrink-0 border-t border-border p-4">
            <div className="flex items-center gap-3 rounded-xl p-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                {(user?.email?.[0] ?? "U").toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {user?.email ?? "Workspace user"}
                </p>
                <p className="text-xs text-muted">Workspace account</p>
              </div>

              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={isLoggingOut}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-lg p-2 text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-50"
              >
                <DashboardIcon name="logout" size={18} />
              </button>
            </div>
          </div>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
            <div className="flex min-h-19 items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted hover:bg-surface lg:hidden"
                >
                  <span className="text-xl leading-none">☰</span>
                </button>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{title}</p>
                  {subtitle && (
                    <p className="hidden truncate text-xs text-muted sm:block">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <ThemeToggle />
                {actions}
              </div>
            </div>
          </header>

          <main className={`min-w-0 flex-1 ${contentClassName}`}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
