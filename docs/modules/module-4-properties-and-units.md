# Module 4: Properties & Units Management

## Overview

Module 4 turns the Module 3 property authorization scaffold into a complete management
feature. It adds property details (address, type, media, amenities, ownership), a dual
property lifecycle (operational status vs public listing status), a new `Unit` domain,
and the owner/manager UI for both.

This module does **not** build the public marketplace, leases, tenants, payments,
applications, or maintenance workflows. `Unit.OCCUPIED`/`RESERVED` states and
`Property.listingStatus` are stored now so later modules can drive them.

## Domain Model

### Property

- Belongs to exactly one `Workspace` (`workspaceId`).
- `ownerUserId` is the real-world property owner, distinct from the workspace `OWNER`
  membership and from `createdBy`/`updatedBy`.
- `status` (`ACTIVE`/`INACTIVE`/`ARCHIVED`) answers "is the property operationally
  managed?".
- `listingStatus` (`DRAFT`/`UNLISTED`/`PUBLISHED`/`ARCHIVED`) answers "is the property
  advertised?". It defaults to `UNLISTED` and is independent of `status`.
- Embedded address: `street`, `area`, `city`, `state`, `postalCode`, `country`,
  `latitude`, `longitude`.
- Embedded media: `images[]` of `{ url, publicId, caption }` (max 20 via API).
- `amenities[]` (max 50 via API).

### Unit

- Belongs to exactly one `Property`; `workspaceId` and `propertyId` are copied from the
  verified route, never the request body.
- `unitNumber` is unique per property among non-archived units.
- Separately paginated; not embedded in the property document.
- Soft delete via `isArchived`/`archivedAt`; documents are retained for future
  lease/payment history.

## Data Rules

### Property required fields on create

`name`, `propertyType`, and `address.street`, `address.city`, `address.state`,
`address.country`. `description`, `address.area`, `address.postalCode`,
`address.latitude`, `address.longitude`, `amenities`, `images`, `ownerUserId`, `status`,
and `listingStatus` are optional.

### Property create constraints

- `status` only `ACTIVE`/`INACTIVE`.
- `listingStatus` only `DRAFT`/`UNLISTED`.
- Publishing/archiving never happens during create.

### Property lifecycle

```
ACTIVE ⇄ INACTIVE
   │         │
   └─────────┴──▶ ARCHIVED (terminal)
```

- Setting the current status is a no-op.
- Archiving requires `property:update` **and** `property:delete`.
- Archiving is rejected while any non-archived unit is `OCCUPIED` or `RESERVED`.
- Archived properties are excluded from lists unless `?status=ARCHIVED`.
- Units cannot be created, updated, status-changed, or archived under an archived
  property (`409`).

### Listing lifecycle

```
DRAFT ⇄ UNLISTED ⇄ PUBLISHED
  └───────┴──────────┴──▶ ARCHIVED (terminal)
```

- Any non-archived listing can move to `ARCHIVED`.
- An operational `ARCHIVED` property cannot become `PUBLISHED`.
- Listing changes use `PATCH /listing-status` with `property:publish`.

### Unit fields

- Required on create: `unitNumber`, `unitType`, `monthlyRent`.
- Optional: `floor`, `bedrooms`, `bathrooms`, `area`, `securityDeposit`, `currency`
  (3-letter ISO, default `INR`), `amenities`, `status`, `description`, `images`.
- Creation `status` only `AVAILABLE`/`INACTIVE`/`MAINTENANCE`.
- Unit numbers are soft-unique per property; a previously archived number may be reused.

### Unit lifecycle

| From | Allowed to |
|---|---|
| `AVAILABLE` | `RESERVED`, `OCCUPIED`, `MAINTENANCE`, `INACTIVE` |
| `RESERVED` | `AVAILABLE`, `OCCUPIED`, `INACTIVE` |
| `OCCUPIED` | `AVAILABLE`, `MAINTENANCE` |
| `MAINTENANCE` | `AVAILABLE`, `INACTIVE` |
| `INACTIVE` | `AVAILABLE` |

- `DELETE /units/:unitId` soft-deletes and is blocked for `OCCUPIED`/`RESERVED` units.
- Archived units are hidden from lists and return `404` on detail access.
- Archived units are excluded from property unit counts and summaries.

## API Endpoints

Base: `/api/workspaces/:workspaceId/properties`.

| Method | Path | Permission |
|---|---|---|
| `GET` | `/` | `property:read` |
| `POST` | `/` | `property:create` |
| `GET` | `/:propertyId` | `property:read` |
| `PATCH` | `/:propertyId` | `property:update` |
| `PATCH` | `/:propertyId/status` | `property:update` (+ `property:delete` to archive) |
| `PATCH` | `/:propertyId/listing-status` | `property:publish` |
| `GET` | `/:propertyId/summary` | `property:read` |
| `GET` | `/:propertyId/units` | `unit:read` |
| `POST` | `/:propertyId/units` | `unit:create` |
| `GET` | `/:propertyId/units/:unitId` | `unit:read` |
| `PATCH` | `/:propertyId/units/:unitId` | `unit:update` |
| `PATCH` | `/:propertyId/units/:unitId/status` | `unit:update` |
| `DELETE` | `/:propertyId/units/:unitId` | `unit:delete` |

All routes also require authentication, an ACTIVE membership, and resource access:

- OWNER/ADMIN: workspace-wide.
- MANAGER/STAFF/VIEWER: only properties with an ACTIVE `PropertyAssignment`.
- Missing, archived, cross-workspace, unassigned, or cross-property resources return
  `404`; `403` is reserved for known members lacking a permission.

### List query contract

Properties: `page` (default 1), `limit` (default 20, max 100), `search`
(name/street/city), `status`, `propertyType`, `listingStatus`, `sort`
(`createdAt`/`updatedAt`/`name`), `order` (`asc`/`desc`).

Units: `page`, `limit`, `search` (unitNumber), `status`, `unitType`, `sort`
(`createdAt`/`updatedAt`/`unitNumber`/`monthlyRent`), `order`.

Responses use shared pagination meta:

```json
{ "page": 1, "limit": 20, "total": 42, "totalPages": 3, "hasNextPage": true, "hasPreviousPage": false }
```

Search input is regex-escaped, and validated query values are read from
`req.validatedQuery` because Express 5 makes `req.query` a read-only getter.

## Permissions

| Role | Properties | Units |
|---|---|---|
| OWNER/ADMIN | Full CRUD, publish, archive | Full CRUD, archive |
| MANAGER | Read/create/update/deactivate; no publish/archive | Read/create/update; no archive |
| STAFF | Read only | Read only |
| VIEWER | Read only | Read only |

Backend permission checks are authoritative. The frontend hides/disables controls with
`<Can>` only for UX; every request is re-authorized server-side.

## Frontend

Routes (all under the protected workspace layout):

- `/workspaces/:workspaceId/properties` - `Properties.tsx`
- `/workspaces/:workspaceId/properties/new` - `CreateProperty.tsx`
- `/workspaces/:workspaceId/properties/:propertyId` - `PropertyDetails.tsx`
- `/workspaces/:workspaceId/properties/:propertyId/edit` - `EditProperty.tsx`

Supporting files:

- `types/property.ts`, `types/unit.ts`, `types/pagination.ts`
- `services/properties.ts`, `services/units.ts`
- `components/properties/PropertyForm.tsx`, `PropertyStatusBadge.tsx`
- `components/units/UnitForm.tsx`, `UnitStatusBadge.tsx`

`PropertyDetails.tsx` shows the property profile, unit summary, filtered/paginated unit
list, inline unit create/edit forms, and status/archive controls. `WorkspaceDashboard`
links to the property list.

## Tests

`server/tests/property-unit.integration.test.js` adds 52 Module 4 tests covering:

- Property creation permissions, validation, server-derived fields, and create-time
  status restrictions.
- Workspace/assignment-scoped listing, pagination, search/filter/sort, and archived
  property visibility.
- Property update, operational transitions, archive permission/blocking, listing
  transitions, and summary aggregation.
- Unit create/read/update/status/archive, duplicate-number protection, archived-unit
  hiding, parent archived-property rejection, and assignment scoping.

The Suite total is 90 passing tests (2 suites). Frontend build and lint pass.

Commands (Windows PowerShell):

```powershell
cmd /c "npm test"       # in server/
cmd /c "npm run build"  # in client/
cmd /c "npm run lint"   # in client/
```

## Out of Scope

Public listings/search, property enquiries/viewings, leases, tenants onboarding,
payments, applications, and maintenance remain future modules. Module 4 only stores and
manages the property/unit records they will reference.
