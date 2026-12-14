import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
  soft?: boolean;
};

export const Card = ({
  children,
  className,
  elevated = false,
  soft = false,
}: CardProps) => (
  <section
    className={[
      "ui-card",
      elevated ? "ui-card--elevated" : "",
      soft ? "ui-card--soft" : "",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ")}
  >
    {children}
  </section>
);

export const CardHeader = ({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) => (
  <div className="ui-card__header">
    <div>
      <h3 className="ui-card__title">{title}</h3>
      {description ? <p className="ui-card__description">{description}</p> : null}
    </div>
    {actions ? <div className="ui-inline">{actions}</div> : null}
  </div>
);

export const CardBody = ({
  children,
  tight = false,
}: {
  children: ReactNode;
  tight?: boolean;
}) => (
  <div className={tight ? "ui-card__body ui-card__body--tight" : "ui-card__body"}>
    {children}
  </div>
);

export const CardFooter = ({ children }: { children: ReactNode }) => (
  <div className="ui-card__footer">{children}</div>
);
