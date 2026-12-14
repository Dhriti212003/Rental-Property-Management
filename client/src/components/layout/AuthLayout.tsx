import { Building2, ShieldCheck, UsersRound } from "lucide-react";
import type { ReactNode } from "react";

import { ThemeToggle } from "../../theme/ThemeToggle";
import { BrandMark } from "./BrandMark";

type AuthLayoutProps = {
  children: ReactNode;
  wide?: boolean;
};

export const AuthLayout = ({ children, wide = false }: AuthLayoutProps) => (
  <div className="auth-shell">
    <aside className="auth-brand-panel">
      <BrandMark light />
      <div className="auth-brand-panel__content">
        <span className="auth-brand-panel__eyebrow">Built for clarity</span>
        <p className="auth-brand-panel__title">
          Property operations, <span>beautifully managed.</span>
        </p>
        <p className="auth-brand-panel__description">
          Bring properties, units, teams, and invitations into one calm,
          permission-aware workspace.
        </p>
        <ul className="auth-feature-list">
          <li>
            <Building2 size={17} aria-hidden="true" />
            <span>One workspace for every property and unit.</span>
          </li>
          <li>
            <UsersRound size={17} aria-hidden="true" />
            <span>Role-aware collaboration without the chaos.</span>
          </li>
          <li>
            <ShieldCheck size={17} aria-hidden="true" />
            <span>Secure sessions, scoped access, and clear controls.</span>
          </li>
        </ul>
      </div>
      <p className="auth-brand-panel__footer">
        Rental Management System · Secure by design
      </p>
    </aside>
    <main className="auth-main">
      <div className="auth-main__theme">
        <ThemeToggle />
      </div>
      <div className={wide ? "auth-card auth-card--wide" : "auth-card"}>
        {children}
      </div>
    </main>
  </div>
);
