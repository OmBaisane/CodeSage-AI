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
    "AI-powered code reviews that help developers understand, review, and improve their code.",
  applicationName: "CodeSage AI",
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
  },
  twitter: {
    card: "summary",
    title: "CodeSage AI — Understand. Review. Improve.",
    description: "AI-powered code reviews for better software quality.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
