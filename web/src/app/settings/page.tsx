import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { SettingsPage } from "@/components/settings/settings-page";

export const metadata: Metadata = {
  title: "Settings | CodeSage AI",
  description: "Manage your CodeSage AI account and preferences.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SettingsRoute() {
  return (
    <AppShell
      title="Settings"
      subtitle="Manage your account, security, and preferences."
    >
      <SettingsPage />
    </AppShell>
  );
}
