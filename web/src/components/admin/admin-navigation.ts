export const adminNavigation = [
  {
    label: "Overview",
    href: "/admin",
    icon: "▦",
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: "◉",
  },
  {
    label: "Review Jobs",
    href: "/admin/reviews",
    icon: "⌘",
  },
  {
    label: "Audit Logs",
    href: "/admin/audit-logs",
    icon: "≡",
  },
];

export function isAdminRouteActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
