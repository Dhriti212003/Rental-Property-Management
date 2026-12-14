import { ShieldX } from "lucide-react";
import { Link } from "react-router-dom";

import { BrandMark } from "../components/layout/BrandMark";
import { getButtonClassName } from "../components/ui/buttonStyles";

function UnauthorizedPage() {
  return (
    <div className="route-state">
      <div className="route-state__card">
        <div className="route-state__brand">
          <BrandMark />
        </div>
        <span className="route-state__icon">
          <ShieldX size={26} aria-hidden="true" />
        </span>
        <p className="route-state__code">Access restricted</p>
        <h1 className="route-state__title">You do not have access</h1>
        <p className="route-state__description">
          Your current workspace role does not include this area. If you believe
          this is a mistake, ask a workspace owner or administrator to review
          your permissions.
        </p>
        <div className="route-state__actions">
          <Link to="/workspaces" className={getButtonClassName()}>
            Go to workspaces
          </Link>
          <Link
            to="/workspaces"
            className={getButtonClassName({ variant: "outline" })}
          >
            Switch workspace
          </Link>
        </div>
      </div>
    </div>
  );
}

export default UnauthorizedPage;
