import {
  AlertCircle,
  CheckCircle2,
  Info,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

export type AlertTone = "success" | "warning" | "danger" | "info";

const ICONS: Record<AlertTone, LucideIcon> = {
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: AlertCircle,
  info: Info,
};

type AlertProps = {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
};

export const Alert = ({ tone = "info", title, children }: AlertProps) => {
  const Icon = ICONS[tone];

  return (
    <div className={`ui-alert ui-alert--${tone}`} role={tone === "danger" ? "alert" : "status"}>
      <Icon className="ui-alert__icon" size={18} aria-hidden="true" />
      <div className="ui-alert__content">
        {title ? <strong>{title}</strong> : null}
        <p>{children}</p>
      </div>
    </div>
  );
};
