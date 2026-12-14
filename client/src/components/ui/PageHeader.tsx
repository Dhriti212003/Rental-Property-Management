import { Link } from "react-router-dom";
import type { ReactNode } from "react";

export type Breadcrumb = {
  label: string;
  to?: string;
};

type PageHeaderProps = {
  title: string;
  description?: string;
  eyebrow?: string;
  breadcrumbs?: Breadcrumb[];
  actions?: ReactNode;
  titleMeta?: ReactNode;
};

export const PageHeader = ({
  title,
  description,
  eyebrow,
  breadcrumbs,
  actions,
  titleMeta,
}: PageHeaderProps) => (
  <header className="ui-page-header">
    <div className="ui-page-header__main">
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <nav className="ui-breadcrumbs" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;

            return (
              <span
                key={`${crumb.label}-${index}`}
                className="ui-breadcrumbs__item"
              >
                {index > 0 ? (
                  <span className="ui-breadcrumbs__separator" aria-hidden="true">
                    /
                  </span>
                ) : null}
                {crumb.to && !isLast ? (
                  <Link to={crumb.to}>{crumb.label}</Link>
                ) : (
                  <span className="ui-breadcrumbs__current">{crumb.label}</span>
                )}
              </span>
            );
          })}
        </nav>
      ) : null}
      {eyebrow ? <p className="ui-page-header__eyebrow">{eyebrow}</p> : null}
      <h1 className="ui-page-header__title">
        {title}
        {titleMeta}
      </h1>
      {description ? (
        <p className="ui-page-header__description">{description}</p>
      ) : null}
    </div>
    {actions ? <div className="ui-page-header__actions">{actions}</div> : null}
  </header>
);
