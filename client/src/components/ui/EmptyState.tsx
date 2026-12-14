import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
};

export const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) => (
  <div className="ui-empty-state">
    <span className="ui-empty-state__icon">
      <Icon size={22} aria-hidden="true" />
    </span>
    <h3 className="ui-empty-state__title">{title}</h3>
    {description ? (
      <p className="ui-empty-state__description">{description}</p>
    ) : null}
    {action}
  </div>
);
