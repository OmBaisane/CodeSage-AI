import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/auth-provider";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://code-sage-ai-psi.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CodeSage AI — Understand. Review. Improve.",
    template: "%s | CodeSage AI",
  },
  description:
    "AI-powered code reviews and safe, approval-based fix proposals that help developers understand, review, and improve their code.",
  applicationName: "CodeSage AI",
  keywords: [
    "AI code review",
    "automated code review",
    "code quality",
    "bug detection",
    "security review",
    "AI code fixes",
    "developer tools",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "CodeSage AI",
    title: "CodeSage AI — Understand. Review. Improve.",
    description:
      "Analyze your code, uncover potential issues and improve software quality with AI-powered code reviews.",
    url: "/",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "CodeSage AI — Understand. Review. Improve.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CodeSage AI — Understand. Review. Improve.",
    description: "AI-powered code reviews and approval-based code fixes.",
    images: ["/opengraph-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
