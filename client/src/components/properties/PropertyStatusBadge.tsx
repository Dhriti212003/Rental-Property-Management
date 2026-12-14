import type {
  PropertyListingStatus,
  PropertyStatus,
} from "../../types/property";
import { Badge, type BadgeTone } from "../ui/Badge";

const PROPERTY_STATUS_TONES: Record<PropertyStatus, BadgeTone> = {
  ACTIVE: "success",
  INACTIVE: "warning",
  ARCHIVED: "neutral",
};

const LISTING_STATUS_TONES: Record<PropertyListingStatus, BadgeTone> = {
  DRAFT: "info",
  UNLISTED: "neutral",
  PUBLISHED: "success",
  ARCHIVED: "neutral",
};

export const PropertyStatusBadge = ({ status }: { status: PropertyStatus }) => (
  <Badge tone={PROPERTY_STATUS_TONES[status]}>{status}</Badge>
);

export const ListingStatusBadge = ({
  status,
}: {
  status: PropertyListingStatus;
}) => <Badge tone={LISTING_STATUS_TONES[status]}>{status}</Badge>;
