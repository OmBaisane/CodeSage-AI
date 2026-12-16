import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="max-w-md text-center">
        <p className="font-mono text-6xl font-bold text-primary">404</p>
        <h1 className="mt-5 font-heading text-3xl font-bold">Page not found</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
