import { Compass } from "lucide-react";
import { Link } from "react-router-dom";

import { BrandMark } from "../components/layout/BrandMark";
import { getButtonClassName } from "../components/ui/buttonStyles";

function NotFoundPage() {
  return (
    <div className="route-state">
      <div className="route-state__card">
        <div className="route-state__brand">
          <BrandMark />
        </div>
        <span className="route-state__icon">
          <Compass size={26} aria-hidden="true" />
        </span>
        <p className="route-state__code">404</p>
        <h1 className="route-state__title">Page not found</h1>
        <p className="route-state__description">
          The page you are looking for may have moved, or the link may be out of
          date.
        </p>
        <div className="route-state__actions">
          <Link to="/workspaces" className={getButtonClassName()}>
            Go to workspaces
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
