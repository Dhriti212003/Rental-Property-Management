# Database Design

## Implemented Entities

### User (Module 1)

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, 2-80 chars |
| `email` | String | Required, unique, lowercase, trimmed, max 254 |
| `passwordHash` | String | Required, bcrypt hash, `select: false` |
| `status` | String | Enum `ACTIVE` / `SUSPENDED`, default `ACTIVE` |
| `createdAt` / `updatedAt` | Date | timestamps |

No global `role` field by design.

### Workspace (Module 2)

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, 2-80 |
| `type` | String | Enum `INDIVIDUAL` / `COMPANY`, required |
| `createdBy` | ObjectId → User | Required, indexed; who created the workspace |
| `status` | String | Enum `ACTIVE` / `SUSPENDED`, default `ACTIVE` |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes: `{ createdBy: 1 }`.

Company-only fields (business email, contact, address) are intentionally deferred
until a workspace settings feature exists; they do not affect access control.

### WorkspaceMember (Module 2)

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `workspaceId` | ObjectId → Workspace | Required |
| `userId` | ObjectId → User | Required |
| `role` | String | Enum `OWNER`/`ADMIN`/`MANAGER`/`STAFF`/`VIEWER`, required |
| `status` | String | Enum `ACTIVE`/`INVITED`/`SUSPENDED`, default `ACTIVE` |
| `joinedAt` | Date | Null while invariant; set when ACTIVE |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes:

- `{ workspaceId: 1, userId: 1 }` **unique** - one membership per user per workspace
  (also serves workspace-first queries).
- `{ userId: 1, status: 1 }` - "list my workspaces" queries.

### WorkspaceInvitation (Module 2)

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `workspaceId` | ObjectId → Workspace | Required |
| `email` | String | Required, lowercase, trimmed, max 254 |
| `role` | String | Enum workspace roles (invitable subset enforced in validation) |
| `invitedBy` | ObjectId → User | Required; who originally issued the invitation (unchanged on resend) |
| `tokenHash` | String | SHA-256 of the raw token, `select: false`; rotated on resend |
| `expiresAt` | Date | Required; 7 days from creation, renewed on resend |
| `status` | String | Enum `PENDING`/`ACCEPTED`/`REVOKED`, default `PENDING` |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes:

- `{ tokenHash: 1 }` unique - fast lookup on acceptance.
- `{ workspaceId: 1, email: 1 }` unique **partial** where `status: "PENDING"` -
  one active invite per email per workspace.
- `{ workspaceId: 1, status: 1 }`.

The raw invitation token is **never persisted**: only `tokenHash` is stored. The
`email` field is the intended recipient and is not a foreign key — it may or may
not belong to an existing `User` at invite time. On acceptance the authenticated
user's email must equal this value. Resending rotates `tokenHash` and renews
`expiresAt` on the same document, so at most one token is ever valid. No email
content or delivery logs are stored in the database.

### Property (Module 4)

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `workspaceId` | ObjectId → Workspace | Required; tenancy boundary |
| `name` | String | Required, trimmed, 2-120 chars |
| `description` | String | Optional, max 2000, default `null` |
| `propertyType` | String | Enum `APARTMENT`/`HOUSE`/`VILLA`/`COMMERCIAL`/`OFFICE`/`PG`/`OTHER`, default `OTHER` |
| `address` | Embedded object | `street`, `area`, `city`, `state`, `postalCode`, `country`, `latitude`, `longitude`; `_id: false` |
| `amenities` | String[] | Trimmed, max 80 chars each; default `[]` |
| `images` | Embedded array | `{ url, publicId, caption }`; URL required with `_id: false`; max 20 via API |
| `listingStatus` | String | Enum `DRAFT`/`UNLISTED`/`PUBLISHED`/`ARCHIVED`, default `UNLISTED` |
| `ownerUserId` | ObjectId → User | Real-world property owner (e.g. Priya); nullable. Distinct from workspace `OWNER` |
| `createdBy` | ObjectId → User | Required; workspace user who created the record |
| `updatedBy` | ObjectId → User | Last writer; nullable |
| `status` | String | Enum `ACTIVE`/`INACTIVE`/`ARCHIVED`, default `ACTIVE` |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes:

- `{ workspaceId: 1, status: 1 }` - list/filter properties in a workspace.
- `{ ownerUserId: 1, workspaceId: 1 }` - "properties owned by this user" (owner
  monitoring).
- `{ workspaceId: 1, createdAt: -1 }` - newest-first management listing.
- `{ workspaceId: 1, propertyType: 1 }` - type filter.
- `{ workspaceId: 1, listingStatus: 1 }` - listing filter.

The address subdocument is optional at the schema level so documents created by the
Module 3 scaffold remain valid, but the Module 4 API requires `street`, `city`,
`state`, and `country` on create. `listingStatus` is deliberately separate from the
operational `status`.

`ownerUserId` is intentionally separate from `Workspace.createdBy`/membership roles:
the person who owns the building is not necessarily the workspace owner or the manager.

### Unit (Module 4)

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `workspaceId` | ObjectId → Workspace | Required; copied from verified route, never body |
| `propertyId` | ObjectId → Property | Required; copied from verified route, never body |
| `unitNumber` | String | Required, trimmed, max 30; unique per property among non-archived units |
| `unitType` | String | Enum `STUDIO`/`1BHK`/`2BHK`/`3BHK`/`4BHK`/`OFFICE`/`SHOP`/`OTHER`, default `OTHER` |
| `floor` | Number | Nullable, -10..200 |
| `bedrooms` / `bathrooms` | Number | 0..50; default `0` |
| `area` | Embedded object | `{ value, unit }` where unit is `SQFT`/`SQM`; nullable |
| `monthlyRent` | Number | Required, min 0 |
| `securityDeposit` | Number | Min 0, default `0` |
| `currency` | String | 3-letter ISO code, uppercase, default `INR` |
| `amenities` | String[] | Trimmed, max 80 chars each; default `[]` |
| `status` | String | Enum `AVAILABLE`/`RESERVED`/`OCCUPIED`/`MAINTENANCE`/`INACTIVE`, default `AVAILABLE` |
| `description` | String | Optional, max 2000, default `null` |
| `images` | Embedded array | Same shape as property images |
| `isArchived` | Boolean | Soft-delete flag, default `false` |
| `archivedAt` | Date | Set when soft-deleted; nullable |
| `createdBy` / `updatedBy` | ObjectId → User | Required creator; nullable last writer |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes:

- `{ workspaceId: 1, propertyId: 1, isArchived: 1, status: 1, createdAt: -1 }` -
  property unit listing, status filter, newest first.
- `{ workspaceId: 1, propertyId: 1, unitNumber: 1 }` **unique partial** where
  `isArchived: false` - prevents duplicate live unit numbers while letting an archived
  number be reused; archived rows remain for history.

Units are a separate collection (not embedded in Property) so future leases/payments
can reference a stable `unitId` and unit lists stay paginatable. Soft deletion keeps
the document intact for history while `verifyUnitAccess` hides archived units as `404`.

### PropertyAssignment (Module 3)

Grants an assignment-scoped member access to one property. OWNER/ADMIN are never
represented here because they already have workspace-wide access.

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `workspaceId` | ObjectId → Workspace | Required |
| `propertyId` | ObjectId → Property | Required |
| `userId` | ObjectId → User | Required; the assigned member |
| `assignedRole` | String | Enum `MANAGER`/`STAFF`/`VIEWER`; must match membership role |
| `assignedBy` | ObjectId → User | Required; who granted the assignment |
| `status` | String | Enum `ACTIVE`/`REVOKED`, default `ACTIVE` |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes:

- `{ workspaceId: 1, propertyId: 1, userId: 1 }` **unique partial** where
  `status: "ACTIVE"` - prevents duplicate active assignments while retaining revoked
  history. A new ACTIVE row is allowed after a revoke.
- `{ workspaceId: 1, userId: 1, status: 1 }` - "which properties is this user
  assigned to?"
- `{ workspaceId: 1, propertyId: 1, status: 1 }` - "who is assigned to this property?"

Limitation: MongoDB partial unique indexes on a single status value mean at most one
ACTIVE row per `(workspace, property, user)`. Revoked rows are unbounded (history) and
are not deduplicated, which is acceptable for an audit trail.

### Tenant (Module 3 scaffold)

> Minimal record to exercise tenant-resource authorization. The full Tenant module
> (applications, leases, onboarding) arrives later. A tenant is **not** a workspace
> member.

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `workspaceId` | ObjectId → Workspace | Required; which workspace manages this tenancy |
| `userId` | ObjectId → User | Required; the tenant's own login account |
| `propertyId` | ObjectId → Property | Required |
| `createdBy` | ObjectId → User | Required; the manager who created the record |
| `status` | String | Enum `ACTIVE` / `INACTIVE`, default `ACTIVE` |
| `createdAt` / `updatedAt` | Date | timestamps |

Indexes:

- `{ workspaceId: 1, userId: 1 }` **unique** - one tenant identity per user per
  workspace.
- `{ userId: 1, status: 1 }` - tenant self-service: "which tenant records belong to me?"
- `{ workspaceId: 1, propertyId: 1, status: 1 }` - management queries per property.

Tenant authorization is derived from `Tenant.userId === authenticated user`; no
`WorkspaceMember` row is created for tenants.

## Relationships / ER Diagram

```
                    creates (1..*)
   ┌───────┐ 1              *   ┌───────────┐
   │ User  │────────────────────│ Workspace │
   └───────┘                    └───────────┘
       │ 1                          │ 1
       │                            │
       │ *                          │ *
   ┌────────────────┐               │
   │ WorkspaceMember│◀──────────────┘  (workspaceId)
   └────────────────┘
       │ *  (userId)
       │ 1
   ┌───────┐
   │ User  │  (same User table)
   └───────┘

   Workspace 1 ──── *  WorkspaceInvitation
                             │ *  (invitedBy)
                             │ 1
                        ┌───────┐
                        │ User  │
                        └───────┘

   WorkspaceInvitation.email ──(intended recipient)──▶ resolves to a User only
                                                       at acceptance (email match)
```

- **User → WorkspaceMember:** one-to-many.
- **Workspace → WorkspaceMember:** one-to-many.
- **User ↔ Workspace:** many-to-many through WorkspaceMember.
- **Workspace → creator:** many-to-one via `createdBy`.
- **Workspace → WorkspaceInvitation:** one-to-many.
- **WorkspaceInvitation → invitedBy User:** many-to-one.
- **WorkspaceInvitation → recipient:** by `email`, not a foreign key (the person
  may not have registered yet); acceptance links it to a User.
- **WorkspaceInvitation → WorkspaceMember (on accept):** creates or reactivates the
  matching membership, then the invitation becomes `ACCEPTED`.

Resource-level relationships (Modules 3-4):

```
   Workspace 1 ──── *  Property 1 ──── *  Unit
       │                  │ 1
       │                  │
       │                  ├──────── *  PropertyAssignment  * ──── 1 User
       │                  │                    (workspaceId + propertyId + userId)
       │                  │
       │                  └──────── *  Tenant  * ──── 1 User (tenant's account)
       │
       └──── *  WorkspaceMember * ──── 1 User
```

- **Workspace → Property:** one-to-many; every property belongs to exactly one workspace.
- **Property → Unit:** one-to-many; every unit belongs to exactly one property and
  inherits its workspace. Both ids are server-derived, so units never move across
  tenants.
- **Property → ownerUserId User:** many-to-one; the real-world owner (may be null).
- **Property ↔ User via PropertyAssignment:** many-to-many with per-link attributes
  (`assignedRole`, `status`, `assignedBy`), scoped to a workspace.
- **Workspace/Property → Tenant:** one-to-many; a tenant record links a user login to
  a property managed by the workspace. Tenants have no `WorkspaceMember` row.
- Assignment, tenant, and unit references are validated server-side so they always
  point at records in the same workspace/property.

## Why Membership Is a Separate Collection

- It is a many-to-many relationship with **per-link attributes** (role, status, joinedAt).
- Unbounded embedded arrays risk the 16 MB document limit.
- Both query directions stay cheap and indexed.
- Concurrent member updates touch one small document, not a shared Workspace.
- A compound unique index enforces duplicate prevention at the database level.

## Planned Entities (future modules)

Lease, Payment, MaintenanceRequest, RentalApplication, PropertyEnquiry, PropertyViewing,
TenantInvitation, TenantAccessRequest.

`Property` and `Unit` are fully implemented in Module 4; `Tenant` remains an
authorization scaffold until the tenant/lease modules arrive. Workspace-owned records
carry `workspaceId` and are queried only within a verified workspace context.
