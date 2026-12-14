import type { PropertyListingStatus, PropertyStatus } from "../../types/property";

const PROPERTY_STATUS_STYLES: Record<
  PropertyStatus,
  { background: string; color: string }
> = {
  ACTIVE: { background: "#dcfce7", color: "#166534" },
  INACTIVE: { background: "#fef3c7", color: "#92400e" },
  ARCHIVED: { background: "#e5e7eb", color: "#374151" },
};

const LISTING_STATUS_STYLES: Record<
  PropertyListingStatus,
  { background: string; color: string }
> = {
  DRAFT: { background: "#e0e7ff", color: "#3730a3" },
  UNLISTED: { background: "#f1f5f9", color: "#334155" },
  PUBLISHED: { background: "#dcfce7", color: "#166534" },
  ARCHIVED: { background: "#e5e7eb", color: "#374151" },
};

const badgeStyle = {
  display: "inline-block",
  borderRadius: 999,
  padding: "0.15rem 0.55rem",
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: 0.3,
};

export const PropertyStatusBadge = ({ status }: { status: PropertyStatus }) => (
  <span style={{ ...badgeStyle, ...PROPERTY_STATUS_STYLES[status] }}>
    {status}
  </span>
);

export const ListingStatusBadge = ({
  status,
}: {
  status: PropertyListingStatus;
}) => (
  <span style={{ ...badgeStyle, ...LISTING_STATUS_STYLES[status] }}>
    {status}
  </span>
);
