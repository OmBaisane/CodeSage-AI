import type { HTMLAttributes } from "react";

type BadgeVariant =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-surface-muted text-foreground",
  primary: "bg-primary-subtle text-primary",
  success: "bg-accent-subtle text-accent",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  danger: "bg-danger/10 text-danger",
  info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
};

export function Badge({
  variant = "default",
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
