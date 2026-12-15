import {
  LayoutDashboard,
  Users,
  ClipboardList,
  ScrollText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface AdminNavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const adminNavigation: AdminNavigationItem[] = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Review Jobs", href: "/admin/reviews", icon: ClipboardList },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: ScrollText },
];

export function isAdminRouteActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}
