# API Documentation

## Base URL

`/api`

Authentication uses the HTTP-only cookie `rental_token` set by login.
All authenticated endpoints require that cookie.

## Error format

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "name", "message": "..." }]
}
```

## Health

### GET /health
- Auth: none · `200`

## Authentication (Module 1)

### POST /auth/register
- Auth: none · Body: `{ name, email, password }` · `201`
- Errors: `400` validation, `409` email taken

### POST /auth/login
- Auth: none · Body: `{ email, password }` · sets cookie · `200`
- Errors: `400` validation, `401` invalid credentials, `403` suspended

### GET /auth/me
- Auth: required · `200 { user }` · Errors: `401`, `403`

### POST /auth/logout
- Auth: none · clears cookie · `200`

## Workspaces (Module 2)

### POST /workspaces
Creates a workspace and the creator's `OWNER` membership atomically.

- Auth: required
- Body:

```json
{ "name": "My Rental Properties", "type": "INDIVIDUAL" }
```

`type` is `INDIVIDUAL` or `COMPANY`.

- Flow: validate → transaction inserts Workspace then WorkspaceMember
  (`role: OWNER`, `status: ACTIVE`, `joinedAt: now`) → response.
- Response `201`:

```json
{
  "success": true,
  "message": "Workspace created successfully",
  "workspace": { "id": "...", "name": "My Rental Properties", "type": "INDIVIDUAL", "status": "ACTIVE", "role": "OWNER", "createdAt": "..." },
  "membership": { "role": "OWNER", "status": "ACTIVE" }
}
```

- Errors: `400` validation, `401` unauthenticated.

### GET /workspaces
Lists workspaces where the current user has an **ACTIVE** membership and the
workspace is ACTIVE. Suspended memberships/workspaces are excluded.

- Auth: required
- Response `200`:

```json
{
  "success": true,
  "workspaces": [
    { "id": "...", "name": "My Rental Properties", "type": "INDIVIDUAL", "role": "OWNER" },
    { "id": "...", "name": "ABC Property Management", "type": "COMPANY", "role": "ADMIN" }
  ]
}
```

- Errors: `401`.

### GET /workspaces/:workspaceId
Returns details for a workspace the user belongs to.

- Auth: required + ACTIVE membership
- Response `200`:

```json
{
  "success": true,
  "workspace": { "id": "...", "name": "...", "type": "COMPANY", "status": "ACTIVE", "role": "ADMIN", "memberCount": 3, "createdAt": "..." }
}
```

- Errors: `400` invalid id, `401`, `404` not found **or not a member**
  (same response to avoid workspace enumeration), `403` suspended membership or
  suspended workspace.

## Members

### GET /workspaces/:workspaceId/members
Lists members (safe fields only; no password hashes).

- Auth: required + ACTIVE membership
- Response `200`:

```json
{
  "success": true,
  "members": [
    {
      "id": "...",
      "user": { "id": "...", "name": "Dhriti", "email": "dhriti@example.com", "accountStatus": "ACTIVE" },
      "role": "OWNER",
      "status": "ACTIVE",
      "joinedAt": "..."
    }
  ]
}
```

- Errors: `400`, `401`, `403`, `404`.

### PATCH /workspaces/:workspaceId/members/:memberId
Suspends or reactivates a membership.

- Auth: required + ACTIVE membership + role `OWNER`/`ADMIN`
- Body: `{ "status": "SUSPENDED" }` or `{ "status": "ACTIVE" }`
- Rules: cannot modify an `OWNER` membership; cannot change your own membership.
- Response `200 { member }`
- Errors: `400` invalid id/body or self-change, `401`, `403` not permitted / owner,
  `404` member not found.

## Invitations

Invitation tokens are generated server-side (32 random bytes, hex) and stored only
as a SHA-256 hash (`tokenHash`). They expire after 7 days. The raw token is embedded
in the invitation email link (`${APP_BASE_URL}/accept-invitation?token=...`) and
returned in the API response **only outside production** (`NODE_ENV !== "production"`)
for testing. It is never stored or logged.

Email is delivered through Nodemailer/SMTP. An invitation is persisted first; email
delivery is attempted afterward and treated as a non-fatal side effect. If delivery
fails, the invitation stays `PENDING` and the response reports `emailSent: false` so
the owner can resend.

Invitation creation and resend are rate limited to **20 requests per 15 minutes per
IP**; exceeding it returns `429` with the standard error shape.

### POST /workspaces/:workspaceId/invitations
Creates an invitation and emails it. Auth: `OWNER`/`ADMIN`.

- Body:

```json
{ "email": "manager@example.com", "role": "MANAGER" }
```

`role` is one of `ADMIN`/`MANAGER`/`STAFF`/`VIEWER`.

- Flow: reject if the email is already a member or a valid pending invitation
  exists → generate token/hash/expiry → save invitation (`PENDING`) → build email →
  send via SMTP.
- Response `201` — email delivered:

```json
{
  "success": true,
  "emailSent": true,
  "message": "Invitation sent successfully",
  "invitation": { "id": "...", "email": "manager@example.com", "role": "MANAGER", "status": "PENDING", "expiresAt": "..." }
}
```

- Response `201` — saved, but email delivery failed (invitation preserved, resendable):

```json
{
  "success": true,
  "emailSent": false,
  "message": "Invitation created, but the email could not be sent",
  "warning": "The invitation was saved in PENDING status. Use resend to try again.",
  "invitation": { "id": "...", "email": "manager@example.com", "role": "MANAGER", "status": "PENDING", "expiresAt": "..." }
}
```

- In non-production both variants also include `invitationToken` (raw token).
- Errors: `400` validation, `401`, `403` role, `404` not a member / workspace,
  `409` already a member / active invitation exists, `429` rate limited.

### GET /workspaces/:workspaceId/invitations
Lists `PENDING` invitations. Auth: `OWNER`/`ADMIN`. `200 { success, invitations }`.

### DELETE /workspaces/:workspaceId/invitations/:invitationId
Revokes a pending invitation (`status → REVOKED`). Auth: `OWNER`/`ADMIN`. `200`.
Errors: `400` not pending, `404` not found.

### POST /workspaces/:workspaceId/invitations/:invitationId/resend
Resends a pending invitation. Auth: `OWNER`/`ADMIN`. The invitation must belong to
`:workspaceId`.

- Rules: only `PENDING` can be resent (`ACCEPTED` → `400` "already been accepted",
  `REVOKED` → `400` "revoked"). Resending generates a **new token**, overwrites
  `tokenHash` (invalidating the previous link), and renews `expiresAt` +7 days on the
  same document — no new row, never two valid tokens.
- Response `200` — email delivered:

```json
{
  "success": true,
  "emailSent": true,
  "message": "Invitation resent successfully",
  "invitation": { "id": "...", "email": "manager@example.com", "role": "MANAGER", "status": "PENDING", "expiresAt": "..." }
}
```

- Email failure returns `200` with `emailSent: false` and a `warning`; the renewed
  invitation remains `PENDING`. In non-production the raw `invitationToken` is
  returned.
- Errors: `400` invalid id / accepted / revoked, `401`, `403`, `404` not found /
  not a member, `429` rate limited.

### POST /invitations/accept
Accepts an invitation for the currently authenticated user.

- Body: `{ "token": "<64 hex chars>" }`
- Rules: token hash must match a `PENDING`, unexpired invitation; the invitation
  email must equal the authenticated user's email; the workspace must be ACTIVE.
  Creates (or reactivates) the `WorkspaceMember` and marks the invitation ACCEPTED.
- Response `200`:

```json
{
  "success": true,
  "message": "Invitation accepted successfully",
  "workspace": { "id": "...", "name": "...", "type": "COMPANY" },
  "membership": { "role": "MANAGER", "status": "ACTIVE" }
}
```

- Errors: `400` invalid/expired/used/revoked token, `401`, `403` email mismatch or
  inactive account, `404` workspace unavailable, `409` already a member.

The frontend accept page is the React route `GET /accept-invitation?token=...` (not
under `/api`). It preserves the token through login/register and auto-accepts once
authenticated. Email matching is enforced by the backend, not the page.

## Authorization (Module 3)

Module 3 replaces scattered role checks with centralized permissions. Every
workspace-scoped endpoint resolves the caller's **stored membership role** and
checks **permissions on the server**; the request body can never supply a role,
permission, `userId`, or `workspaceId` that grants access.

Roles (stored value → business concept):

| Stored | Concept | Resource scope |
|---|---|---|
| `OWNER` | Workspace owner | Entire workspace |
| `ADMIN` | Administrator | Entire workspace |
| `MANAGER` | `PROPERTY_MANAGER` | Assigned properties only |
| `STAFF` | Staff | Assigned properties only |
| `VIEWER` | `PROPERTY_OWNER_VIEWER` | Assigned properties only (read-only) |

Workspace authorization middleware order:

```
authenticate → resolveWorkspace → requireWorkspaceMembership → requirePermission → verifyResourceAccess → controller
```

### Workspace selection

Workspace-scoped routes accept the workspace id in the URL
(`/workspaces/:workspaceId/...`). Authorization endpoints without a path id accept
`?workspaceId=` or the `X-Workspace-Id` header. The id is always re-verified against
an ACTIVE membership; non-members receive `404` to avoid enumeration.

### GET /permissions/me

Returns the caller's effective role and permission list for the selected workspace.
Permissions are computed entirely server-side.

- Auth: required + ACTIVE membership
- Workspace: `?workspaceId=...` or `X-Workspace-Id`
- Response `200`:

```json
{
  "success": true,
  "workspace": { "id": "...", "name": "Workspace A - Management Co", "type": "COMPANY" },
  "membership": {
    "status": "ACTIVE",
    "role": "MANAGER",
    "roleLabel": "PROPERTY_MANAGER",
    "scope": "ASSIGNED_PROPERTIES",
    "isAssignmentScoped": true
  },
  "permissions": ["property:read", "property:update", "unit:read", "..."],
  "assignedPropertyIds": ["<property id>", "<property id>"]
}
```

- `assignedPropertyIds` is `null` for workspace-scoped roles and an array for
  assignment-scoped roles.
- Errors: `400` missing/invalid workspace id, `401`, `403` suspended membership,
  `404` not a member or workspace not found.

## Properties & Units (Module 4)

All routes are workspace-scoped under `/api/workspaces/:workspaceId/properties`.
Authorization runs in this order: authenticate → validate params → resolve workspace →
require ACTIVE membership → require permission → verify property access (and, for
unit routes, verify unit access) → validate body/query. Spoofed `workspaceId`,
`createdBy`, `updatedBy`, or `propertyId` body fields are ignored/derived server-side.

Property list/detail access is workspace-wide for OWNER/ADMIN and assignment-scoped
for MANAGER/STAFF/VIEWER (ACTIVE `PropertyAssignment` required). Cross-workspace or
unassigned resources return `404`; `403` is reserved for a known member lacking a
permission.

### GET /workspaces/:workspaceId/properties

Lists properties visible to the caller. `ARCHIVED` properties are excluded by default.

- Auth + `property:read`
- Query: `page` (default 1), `limit` (default 20, max 100), `search` (name/street/city),
  `status` (`ACTIVE`/`INACTIVE`/`ARCHIVED`), `propertyType`, `listingStatus`,
  `sort` (`createdAt`/`updatedAt`/`name`, default `createdAt`), `order`
  (`asc`/`desc`, default `desc`).
- Response `200`:

```json
{
  "success": true,
  "properties": [
    {
      "id": "...",
      "workspaceId": "...",
      "name": "Maple Building",
      "description": null,
      "propertyType": "APARTMENT",
      "address": { "street": "12 MG Road", "area": null, "city": "Pune", "state": "MH", "postalCode": "411001", "country": "India", "latitude": null, "longitude": null },
      "amenities": [],
      "images": [],
      "listingStatus": "UNLISTED",
      "ownerUserId": "...",
      "createdBy": "...",
      "updatedBy": "...",
      "status": "ACTIVE",
      "createdAt": "...",
      "updatedAt": "...",
      "unitCount": 4
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 1, "totalPages": 1, "hasNextPage": false, "hasPreviousPage": false }
}
```

- Errors: `400` validation, `401`, `403`, `404`.

### POST /workspaces/:workspaceId/properties

- Auth + `property:create`
- Body:

```json
{
  "name": "Maple Building",
  "description": "Optional",
  "propertyType": "APARTMENT",
  "address": { "street": "12 MG Road", "city": "Pune", "state": "MH", "country": "India", "postalCode": "411001" },
  "amenities": ["Parking"],
  "images": [{ "url": "https://example.com/photo.jpg", "caption": "Front" }],
  "ownerUserId": "<optional user id>",
  "status": "ACTIVE",
  "listingStatus": "UNLISTED"
}
```

- Required: `name`, `propertyType`, `address.street`, `address.city`, `address.state`,
  `address.country`. `description`, `area`, `postalCode`, `latitude`, `longitude`,
  `amenities`, `images`, and `ownerUserId` are optional.
- Create choices: `status` only `ACTIVE`/`INACTIVE`; `listingStatus` only
  `DRAFT`/`UNLISTED`. Publishing and archiving use their dedicated endpoints.
- Response `201 { success: true, message, property }`.
- Errors: `400` validation / owner user missing or inactive, `401`, `403`, `404`.

### GET /workspaces/:workspaceId/properties/:propertyId

- Auth + `property:read` + property access
- Response `200` includes the serialized property (plus `unitCount`), a unit summary,
  and the caller's access scope:

```json
{
  "success": true,
  "property": { "id": "...", "name": "Maple Building", "status": "ACTIVE", "listingStatus": "UNLISTED", "unitCount": 4, "...": "..." },
  "summary": {
    "totalUnits": 4,
    "byStatus": { "AVAILABLE": 2, "RESERVED": 1, "OCCUPIED": 1, "MAINTENANCE": 0, "INACTIVE": 0 },
    "occupancyRate": 25
  },
  "access": { "scope": "ASSIGNED_PROPERTY" }
}
```

- `access.scope` is `WORKSPACE` for OWNER/ADMIN or `ASSIGNED_PROPERTY` for assigned
  roles. `occupancyRate` is `OCCUPIED / totalUnits * 100` rounded to 2 decimals.
- Errors: `400` invalid ids, `401`, `403`, `404` — cross-workspace ids and unassigned
  properties both return `404` so existence is never leaked.

### PATCH /workspaces/:workspaceId/properties/:propertyId

Updates editable fields: `name`, `description`, `propertyType`, `address` (partial
merge), `amenities`, `images`, `ownerUserId`. Does not change status/listing.

- Auth + `property:update` + property access
- Response `200 { success, message, property }`
- Errors: `400` validation / bad owner, `401`, `403`, `404`.

### PATCH /workspaces/:workspaceId/properties/:propertyId/status

- Auth + `property:update` + property access
- Body: `{ "status": "ACTIVE" | "INACTIVE" | "ARCHIVED" }`
- Transitions: `ACTIVE ⇄ INACTIVE`; either may go to `ARCHIVED`; `ARCHIVED` is
  terminal. Setting the current status is a no-op.
- Archiving additionally requires `property:delete` and is rejected while any
  non-archived unit is `OCCUPIED` or `RESERVED`.
- Response `200 { success, message, property }`
- Errors: `400`, `401`, `403` missing `property:delete` for archive, `404`, `409`
  illegal transition or blocking units.

### PATCH /workspaces/:workspaceId/properties/:propertyId/listing-status

- Auth + `property:publish` + property access
- Body: `{ "listingStatus": "DRAFT" | "UNLISTED" | "PUBLISHED" | "ARCHIVED" }`
- Transitions: `DRAFT ⇄ UNLISTED ⇄ PUBLISHED`; any may go to `ARCHIVED`;
  `ARCHIVED` is terminal. An operationally `ARCHIVED` property cannot be published.
- Response `200 { success, message, property }`
- Errors: `400`, `401`, `403`, `404`, `409` illegal transition.

### GET /workspaces/:workspaceId/properties/:propertyId/summary

- Auth + `property:read` + property access
- Response `200 { success, propertyId, summary: { totalUnits, byStatus, occupancyRate } }`
- Non-archived units only. Errors: `400`, `401`, `403`, `404`.

### GET /workspaces/:workspaceId/properties/:propertyId/units

- Auth + `unit:read` + property access
- Query: `page`, `limit` (max 100), `search` (unitNumber), `status`, `unitType`,
  `sort` (`createdAt`/`updatedAt`/`unitNumber`/`monthlyRent`), `order`.
- Response `200 { success, units[], pagination }`. Archived units are excluded.
- Errors: `400`, `401`, `403`, `404`.

### POST /workspaces/:workspaceId/properties/:propertyId/units

- Auth + `unit:create` + property access. Parent property must not be `ARCHIVED`.
- Body:

```json
{
  "unitNumber": "A-101",
  "unitType": "2BHK",
  "floor": 1,
  "bedrooms": 2,
  "bathrooms": 2,
  "area": { "value": 950, "unit": "SQFT" },
  "monthlyRent": 25000,
  "securityDeposit": 50000,
  "currency": "INR",
  "amenities": ["Balcony"],
  "status": "AVAILABLE",
  "description": "Optional",
  "images": []
}
```

- Required: `unitNumber`, `unitType`, `monthlyRent`.
- Creation `status` is limited to `AVAILABLE`/`INACTIVE`/`MAINTENANCE`.
- Response `201 { success, message, unit }`
- Errors: `400`, `401`, `403`, `404`, `409` duplicate unit number or archived property.

### GET /workspaces/:workspaceId/properties/:propertyId/units/:unitId

- Auth + `unit:read` + property access + unit access
- Response `200 { success, unit }`. Missing, cross-property, or archived units return
  `404`.
- Errors: `400`, `401`, `403`, `404`.

### PATCH /workspaces/:workspaceId/properties/:propertyId/units/:unitId

- Auth + `unit:update` + property access + unit access. Parent property must not be
  `ARCHIVED`. Updates descriptive/rent fields only; status has its own endpoint.
- Response `200 { success, message, unit }`
- Errors: `400`, `401`, `403`, `404`, `409` duplicate unit number / archived property.

### PATCH /workspaces/:workspaceId/properties/:propertyId/units/:unitId/status

- Auth + `unit:update` + property access + unit access
- Body: `{ "status": "AVAILABLE" | "RESERVED" | "OCCUPIED" | "MAINTENANCE" | "INACTIVE" }`
- Transitions:

| From | Allowed to |
|---|---|
| `AVAILABLE` | `RESERVED`, `OCCUPIED`, `MAINTENANCE`, `INACTIVE` |
| `RESERVED` | `AVAILABLE`, `OCCUPIED`, `INACTIVE` |
| `OCCUPIED` | `AVAILABLE`, `MAINTENANCE` |
| `MAINTENANCE` | `AVAILABLE`, `INACTIVE` |
| `INACTIVE` | `AVAILABLE` |

- Response `200 { success, message, unit }`
- Errors: `400`, `401`, `403`, `404`, `409` illegal transition or archived property.

### DELETE /workspaces/:workspaceId/properties/:propertyId/units/:unitId

Soft-deletes a unit (`isArchived: true`, `archivedAt` set); the document is retained.
Blocked while the unit is `OCCUPIED` or `RESERVED`.

- Auth + `unit:delete` + property access + unit access
- Response `200 { success, message, unit }` (unit has `isArchived: true`)
- Errors: `400`, `401`, `403`, `404`, `409` occupied/reserved unit.

### Property assignments

Only assignment-scoped members (`MANAGER`/`STAFF`/`VIEWER`) are assignable; OWNER/ADMIN
already have workspace-wide access. All endpoints require `property:manage_assignments`
and verify the property belongs to the workspace.

#### POST /workspaces/:workspaceId/properties/:propertyId/assignments

- Body: `{ "userId": "<user id>", "assignedRole": "MANAGER" | "STAFF" | "VIEWER" }`
  (`assignedRole` is optional and must match the member's current workspace role)
- Response `201 { success, message, assignment }`
- Rules: target must be an ACTIVE member with an assignment-scoped role; duplicates
  are rejected by a partial unique index.
- Errors: `400` invalid body / not active member / workspace-wide role, `403`, `404`
  property not found in workspace, `409` duplicate active assignment.

#### GET /workspaces/:workspaceId/properties/:propertyId/assignments

Lists active assignments with safe user fields. Response `200 { success, assignments[] }`.

#### DELETE /workspaces/:workspaceId/properties/:propertyId/assignments/:userId

Revokes an active assignment (`status → REVOKED`). The row is retained for history. A
new active assignment can be created later. Response `200`. Errors: `404` no active
assignment.

#### GET /workspaces/:workspaceId/members/:userId/assignments

Lists the active property assignments for a member. Requires
`property:manage_assignments`. Response `200 { success, userId, assignments[] }`.

### Members and role management (permission-gated)

| Endpoint | Permission |
|---|---|
| `GET /workspaces/:workspaceId/members` | `workspace:read` |
| `PATCH /workspaces/:workspaceId/members/:memberId` | `workspace:manage_members` |
| `PATCH /workspaces/:workspaceId/members/:memberId/role` | `workspace:manage_roles` |
| Invitation create/list/revoke/resend | `workspace:manage_members` |

#### PATCH /workspaces/:workspaceId/members/:memberId/role

- Body: `{ "role": "ADMIN" | "MANAGER" | "STAFF" | "VIEWER" }`
- Rules: an OWNER's role cannot be changed; nobody can change their own role; a role
  cannot be set to `OWNER` here (ownership transfer is separate); an ADMIN can only
  grant a role whose permissions they already hold.
- Response `200 { success, message, member }`
- Errors: `400` self-change / invalid role / role becomes OWNER per validation,
  `403` owner or privilege escalation, `404` member not found.

### Tenant self-service (tenants are not workspace members)

Tenant access derives from `Tenant.userId`, never from a workspace role. Endpoints
under `/tenant` deliberately skip workspace resolution.

#### GET /tenant/me

Lists the tenant records linked to the authenticated user.

- Auth required. Response `200 { success, tenants[] }`.

#### GET /tenant/:tenantId

Returns one tenant record only if `Tenant.userId === authenticated user`. Guessing
another tenant's id returns `404` (IDOR defense).

- Response `200 { success, tenant }`
- Errors: `400` invalid id, `401`, `403` inactive tenant, `404` not found / not yours.

### Permission errors

- `401` — no cookie, invalid/expired token, inactive user.
- `403` — active membership but insufficient permission, suspended membership, or
  suspended workspace.
- `404` — resource outside the caller's workspace/resource scope (prevents
  cross-workspace and cross-tenant existence disclosure).

