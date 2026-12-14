const PROPERTY_STATUSES = ["ACTIVE", "INACTIVE", "ARCHIVED"];

// Operational status (managed / not managed / historical) is intentionally
// separate from the public listing lifecycle. Publishing is a marketplace
// concern and must never be implied by the operational status.
const PROPERTY_LISTING_STATUSES = [
  "DRAFT",
  "UNLISTED",
  "PUBLISHED",
  "ARCHIVED",
];

const PROPERTY_TYPES = [
  "APARTMENT",
  "HOUSE",
  "VILLA",
  "COMMERCIAL",
  "OFFICE",
  "PG",
  "OTHER",
];

const PROPERTY_AREA_UNITS = ["SQFT", "SQM"];

// A property may be created as a draft or kept private, but it can never be
// published (or archived) in the same request. Publishing requires the
// dedicated permission and endpoint.
const CREATABLE_LISTING_STATUSES = ["DRAFT", "UNLISTED"];
const CREATABLE_PROPERTY_STATUSES = ["ACTIVE", "INACTIVE"];

module.exports = {
  PROPERTY_STATUSES,
  PROPERTY_LISTING_STATUSES,
  PROPERTY_TYPES,
  PROPERTY_AREA_UNITS,
  CREATABLE_LISTING_STATUSES,
  CREATABLE_PROPERTY_STATUSES,
};
