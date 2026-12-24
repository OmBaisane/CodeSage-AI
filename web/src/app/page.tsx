import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

const reviewCategories = [
  {
    number: "01",
    title: "Correctness",
    description: "Identify logic errors, edge cases and potential bugs.",
  },
  {
    number: "02",
    title: "Security",
    description: "Spot vulnerable patterns and security weaknesses.",
  },
  {
    number: "03",
    title: "Reliability",
    description: "Discover failure points and unexpected behavior.",
  },
  {
    number: "04",
    title: "Maintainability",
    description: "Improve readability, structure and code quality.",
  },
  {
    number: "05",
    title: "Performance",
    description: "Find inefficient operations and optimization opportunities.",
  },
];

export default function Home() {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://code-sage-ai-psi.vercel.app";
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "CodeSage AI",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    url: siteUrl,
    description:
      "AI-powered code reviews and code fix proposals that help developers understand, review, and improve their code.",
  };

  return (
    <main className="min-h-screen overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5 lg:px-10">
        <Link
          href="/"
          aria-label="CodeSage AI home"
          className="flex min-w-0 shrink items-center gap-2"
        >
          <Image
            src="/brand/logo-mark-light.svg"
            alt=""
            width={120}
            height={120}
            priority
            className="h-9 w-9 shrink-0 dark:hidden sm:h-10 sm:w-10"
          />
          <Image
            src="/brand/logo-mark-dark.svg"
            alt=""
            width={120}
            height={120}
            priority
            className="hidden h-9 w-9 shrink-0 dark:block sm:h-10 sm:w-10"
          />
          <span className="flex min-w-0 flex-col">
            <span className="whitespace-nowrap font-heading text-base font-bold leading-tight tracking-tight sm:text-xl">
              CodeSage <span className="text-primary">AI</span>
            </span>
            <span className="mt-1 hidden whitespace-nowrap text-[10px] font-medium tracking-wide text-muted sm:block sm:text-xs">
              Understand. Review. Improve.
            </span>
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex shrink-0 items-center gap-2 sm:gap-5"
        >
          <ThemeToggle />
          <Link
            href="/login"
            className="whitespace-nowrap px-1 py-2 text-xs font-semibold text-muted transition-colors hover:text-foreground sm:px-0 sm:text-sm"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="whitespace-nowrap rounded-lg bg-primary px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:px-5 sm:text-sm"
          >
            Get started
          </Link>
        </nav>
      </header>

      <section className="relative mx-auto flex w-full max-w-7xl flex-col items-center px-5 pb-20 pt-16 text-center sm:px-6 sm:pb-24 sm:pt-20 lg:px-10 lg:pt-28">
        <div className="pointer-events-none absolute left-1/2 top-12 -z-10 size-105 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-subtle px-4 py-2 text-xs font-semibold tracking-wide text-primary">
          <span className="size-2 rounded-full bg-accent" />
          INTELLIGENT CODE REVIEW
        </div>

        <h1 className="max-w-4xl font-heading text-4xl font-bold leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
          Understand.
          <br />
          Review.
          <span className="text-primary"> Improve.</span>
        </h1>

        <p className="mt-8 max-w-2xl text-base leading-8 text-muted sm:text-lg">
          Go beyond surface-level feedback. CodeSage AI analyzes your code,
          uncovers potential issues and delivers actionable insights to help you
          write better software.
        </p>

        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
          <Link
            href="/register"
            className="rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:bg-primary-hover"
          >
            Start reviewing your code
            <span aria-hidden="true" className="ml-2">
              →
            </span>
          </Link>
          <Link
            href="#features"
            className="rounded-xl border border-border bg-surface-elevated px-7 py-3.5 text-sm font-semibold transition-colors hover:bg-surface-muted"
          >
            Explore features
          </Link>
        </div>

        <div className="mt-16 flex flex-wrap justify-center gap-x-8 gap-y-3 text-xs font-medium text-muted">
          <span>Multi-file analysis</span>
          <span>·</span>
          <span>Actionable findings</span>
          <span>·</span>
          <span>Independent validation</span>
        </div>
      </section>

      <section
        id="features"
        className="border-y border-border bg-surface/70 px-6 py-20 lg:px-10"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              What we analyze
            </p>
            <h2 className="mt-4 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              More than just finding bugs.
            </h2>
            <p className="mt-5 leading-7 text-muted">
              Get a structured understanding of your code across the areas that
              matter for building reliable software.
            </p>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {reviewCategories.map((category) => (
              <article
                key={category.number}
                className="group rounded-2xl border border-border bg-surface-elevated p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg focus-within:border-primary/50"
              >
                <span className="font-mono text-xs font-semibold text-primary">
                  {category.number}
                </span>
                <h3 className="mt-7 font-heading text-lg font-bold">
                  {category.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-muted">
                  {category.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-6 sm:py-20 lg:px-10">
        <div className="rounded-3xl border border-primary/15 bg-primary-subtle/50 px-6 py-14 sm:px-12 sm:py-16">
          <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Better code starts with better insights.
          </h2>
          <p className="mx-auto ml-0 mt-5 max-w-xl leading-7 text-muted">
            Make every review an opportunity to understand your code and improve
            the way you build software.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Get started with CodeSage AI
            <span aria-hidden="true" className="ml-2">
              →
            </span>
          </Link>
        </div>
      </section>

      <footer className="border-t border-border px-5 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-sm text-muted sm:flex-row">
          <span className="font-heading font-semibold text-foreground">
            CodeSage AI
          </span>
          <span>Understand. Review. Improve.</span>
          <span>© {new Date().getFullYear()} CodeSage AI</span>
        </div>
      </footer>
    </main>
  );
}
