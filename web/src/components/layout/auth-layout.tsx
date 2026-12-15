import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Code2, Sparkles } from "lucide-react";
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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-5 py-12 sm:px-6">
      <div className="pointer-events-none absolute -left-40 top-0 size-96 rounded-full bg-primary/10 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 size-96 rounded-full bg-primary/10 blur-[120px]" />

      <div className="absolute right-5 top-5 z-20 sm:right-7 sm:top-7">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <Link
          href="/"
          className="mb-8 flex flex-col items-center gap-2"
          aria-label="CodeSage AI home"
        >
          <div className="relative flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 shadow-sm">
            <Image
              src="/brand/logo-mark-light.svg"
              alt=""
              width={120}
              height={120}
              priority
              className="size-9 object-contain dark:hidden"
            />

            <Image
              src="/brand/logo-mark-dark.svg"
              alt=""
              width={120}
              height={120}
              priority
              className="hidden size-9 object-contain dark:block"
            />
          </div>

          <span className="font-heading text-2xl font-bold tracking-tight">
            CodeSage <span className="text-primary">AI</span>
          </span>

          <span className="text-xs font-medium tracking-wide text-muted">
            Understand. Review. Improve.
          </span>
        </Link>

        <div className="rounded-2xl border border-border bg-surface-elevated p-6 shadow-2xl shadow-black/5 sm:p-9">
          <div className="mb-7 text-center">
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
              <Sparkles size={13} />
              Built for better code
            </div>

            <h1 className="font-heading text-2xl font-bold tracking-tight">
              {title}
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
          </div>

          {children}

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <Code2 size={16} className="text-muted" />
            <div className="h-px flex-1 bg-border" />
          </div>

          <p className="text-center text-sm text-muted">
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
