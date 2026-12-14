import type { UnitStatus } from "../../types/unit";

const UNIT_STATUS_STYLES: Record<
  UnitStatus,
  { background: string; color: string }
> = {
  AVAILABLE: { background: "#dcfce7", color: "#166534" },
  RESERVED: { background: "#dbeafe", color: "#1e40af" },
  OCCUPIED: { background: "#ede9fe", color: "#5b21b6" },
  MAINTENANCE: { background: "#fef3c7", color: "#92400e" },
  INACTIVE: { background: "#e5e7eb", color: "#374151" },
};

const badgeStyle = {
  display: "inline-block",
  borderRadius: 999,
  padding: "0.15rem 0.55rem",
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: 0.3,
};

export const UnitStatusBadge = ({ status }: { status: UnitStatus }) => (
  <span style={{ ...badgeStyle, ...UNIT_STATUS_STYLES[status] }}>
    {status}
  </span>
);
