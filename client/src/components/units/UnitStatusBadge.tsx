import type { UnitStatus } from "../../types/unit";
import { Badge, type BadgeTone } from "../ui/Badge";

const UNIT_STATUS_TONES: Record<UnitStatus, BadgeTone> = {
  AVAILABLE: "success",
  RESERVED: "info",
  OCCUPIED: "brand",
  MAINTENANCE: "warning",
  INACTIVE: "neutral",
};

export const UnitStatusBadge = ({ status }: { status: UnitStatus }) => (
  <Badge tone={UNIT_STATUS_TONES[status]}>{status}</Badge>
);
