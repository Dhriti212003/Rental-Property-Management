const UNIT_TYPES = [
  "STUDIO",
  "1BHK",
  "2BHK",
  "3BHK",
  "4BHK",
  "OFFICE",
  "SHOP",
  "OTHER",
];

const UNIT_STATUSES = [
  "AVAILABLE",
  "RESERVED",
  "OCCUPIED",
  "MAINTENANCE",
  "INACTIVE",
];

const UNIT_AREA_UNITS = ["SQFT", "SQM"];

// OCCUPIED and RESERVED are outcomes of leasing/reservation workflows, not
// manual creation choices.
const CREATABLE_UNIT_STATUSES = ["AVAILABLE", "INACTIVE", "MAINTENANCE"];

// Manual status changes follow these transitions. When the Lease module lands,
// OCCUPIED transitions become lease-driven instead of manual.
const UNIT_STATUS_TRANSITIONS = Object.freeze({
  AVAILABLE: ["RESERVED", "OCCUPIED", "MAINTENANCE", "INACTIVE"],
  RESERVED: ["AVAILABLE", "OCCUPIED", "INACTIVE"],
  OCCUPIED: ["AVAILABLE", "MAINTENANCE"],
  MAINTENANCE: ["AVAILABLE", "INACTIVE"],
  INACTIVE: ["AVAILABLE"],
});

const UNIT_SORT_FIELDS = ["createdAt", "updatedAt", "unitNumber", "monthlyRent"];

module.exports = {
  UNIT_TYPES,
  UNIT_STATUSES,
  UNIT_AREA_UNITS,
  CREATABLE_UNIT_STATUSES,
  UNIT_STATUS_TRANSITIONS,
  UNIT_SORT_FIELDS,
};
