import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  description: string;
  footerText: string;
  footerLinkText: string;
  footerHref: string;
}

export function AuthLayout({
  children,
  title,
  description,
  footerText,
  footerLinkText,
  footerHref,
}: AuthLayoutProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 z-0 size-105 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

      <div className="absolute right-6 top-6 z-10">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <Link
          href="/"
          className="mb-9 flex flex-col items-center gap-2"
          aria-label="CodeSage AI home"
        >
          <Image
            src="/brand/logo-mark-light.svg"
            alt=""
            width={120}
            height={120}
            priority
            className="h-12 w-12 dark:hidden"
          />

          <Image
            src="/brand/logo-mark-dark.svg"
            alt=""
            width={120}
            height={120}
            priority
            className="hidden h-12 w-12 dark:block"
          />

          <span className="font-heading text-2xl font-bold tracking-tight">
            CodeSage <span className="text-primary">AI</span>
          </span>

          <span className="text-xs font-medium tracking-wide text-muted">
            Understand. Review. Improve.
          </span>
        </Link>

        <div className="rounded-2xl border border-border bg-surface-elevated p-7 shadow-xl shadow-black/5 sm:p-9">
          <div className="mb-7 text-center">
            <h1 className="font-heading text-2xl font-bold tracking-tight">
              {title}
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
          </div>

          {children}

          <p className="mt-7 text-center text-sm text-muted">
            {footerText}{" "}
            <Link
              href={footerHref}
              className="font-semibold text-primary transition-colors hover:underline"
            >
              {footerLinkText}
            </Link>
          </p>
        </div>

        <p className="mt-7 text-center text-xs text-muted">
          © {new Date().getFullYear()} CodeSage AI. All rights reserved.
        </p>
      </div>
    </main>
  );
}
