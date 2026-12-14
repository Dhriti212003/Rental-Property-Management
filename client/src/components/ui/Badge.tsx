import type { ReactNode } from "react";

export type BadgeTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "brand"
  | "neutral"
  | "navy";

type BadgeProps = {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
};

export const Badge = ({ tone = "neutral", children, className }: BadgeProps) => (
  <span
    className={[`ui-badge ui-badge--${tone}`, className ?? ""]
      .filter(Boolean)
      .join(" ")}
  >
    {children}
  </span>
);
