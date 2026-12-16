import type { ReactNode } from "react";

export type BadgeTone = "success" | "warning" | "info" | "danger" | "neutral";

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: "border-success/25 bg-success/10 text-success",
  warning: "border-warning/25 bg-warning/10 text-warning",
  info: "border-greige bg-sky/50 text-charcoal",
  danger: "border-danger/25 bg-danger/10 text-danger",
  neutral: "border-greige bg-beige text-mocha",
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = "neutral", children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
