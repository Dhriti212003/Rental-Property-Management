import { Building2 } from "lucide-react";
import { Link } from "react-router-dom";

type BrandMarkProps = {
  to?: string;
  light?: boolean;
  compact?: boolean;
  tagline?: string;
};

export const BrandMark = ({
  to = "/workspaces",
  light = false,
  compact = false,
  tagline = "Property operations",
}: BrandMarkProps) => {
  const className = [
    "brand-mark",
    light ? "brand-mark--light" : "",
    compact ? "brand-mark--compact" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Link to={to} className={className} aria-label="Rental Management home">
      <span className="brand-mark__icon" aria-hidden="true">
        <Building2 size={20} />
      </span>
      {compact ? null : (
        <span className="brand-mark__copy">
          <span className="brand-mark__name">Rental Management</span>
          <span className="brand-mark__tagline">{tagline}</span>
        </span>
      )}
    </Link>
  );
};
