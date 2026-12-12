"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { AdminMobileNav } from "./admin-mobile-nav";

export function AdminHeader() {
  const { logout } = useAuth();
  const router = useRouter();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      router.replace("/login");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur">
      <div className="flex min-h-16 items-center justify-between gap-4 px-5 sm:px-8">
        <div>
          <p className="text-xs text-muted lg:hidden">CodeSage AI / Admin</p>

          <h1 className="text-base font-semibold">Administration</h1>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />

          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? "Signing out..." : "Sign out"}
          </Button>
        </div>
      </div>

      <AdminMobileNav />
    </header>
  );
}
