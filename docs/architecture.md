# System Architecture

## Architecture Pattern

Modular Monolith

## Frontend

React + TypeScript + Vite

## Backend

Node.js + Express.js

## Database

MongoDB + Mongoose

## Application Structure

- Client application
- Backend REST API
- MongoDB database

## Backend Layering

A request travels through these layers:

1. Route (`*.routes.js`) - maps method + path to middleware and controller.
2. Validation middleware (`utils/validate.js` + `*.validation.js`) - validates and normalizes input with Zod.
3. Auth middleware (`middlewares/auth.middleware.js`) - verifies the JWT cookie, loads the user, enforces ACTIVE status, attaches `req.user`.
4. Authorization (`middlewares/authorization.middleware.js`) - resolves the workspace, loads the ACTIVE membership, enforces permission checks, and applies resource-level access (`verifyPropertyAccess`, `verifyUnitAccess`, property assignment / tenant ownership); `workspace.middleware.js` composes the same primitives for Module 2 routes.
5. Rate-limit middleware (`middlewares/rate-limit.middleware.js`) - throttles invitation create/resend per IP.
6. Controller (`*.controller.js`) - HTTP concerns (status codes, cookies, response shape).
7. Service (`*.service.js`) - business logic and database access.
8. Email delivery (`config/email.js` + `services/email.service.js` + `templates/*.template.js`) - provider-agnostic sending invoked by the invitation service.
9. Model (`*.model.js`) - Mongoose schema, validation, and indexes.
10. Error handling - not-found middleware for unmatched routes, centralized error middleware for thrown errors.

## Authentication Flow (Module 1)

1. `POST /api/auth/login` verifies the password with bcrypt and checks `status === ACTIVE`.
2. The server signs a JWT with the user id in `sub` (no role) and sets it in an HTTP-only cookie.
3. On load the client calls `GET /api/auth/me`; the browser sends the cookie.
4. Protected routes verify the token and reload the user from the database.
5. Logout clears the cookie.

## Workspace Architecture (Module 2)

- A **User** is global. A **Workspace** is a tenancy boundary.
- **WorkspaceMember** is the join collection linking User ↔ Workspace, carrying the
  workspace-specific `role` and `status`.
- Workspace-owned records (properties, leases, etc.) will carry `workspaceId` and
  must always be queried within a verified workspace context.
- Creating a workspace also creates the creator's `OWNER` membership atomically.

### Workspace creation flow

```
POST /api/workspaces
  → requireAuth
  → Zod validation (name, type)
  → workspace.service.createWorkspace
      → transaction: insert Workspace + insert WorkspaceMember(role=OWNER, status=ACTIVE)
  → 201 { workspace, membership }
```

- On Atlas (replica set) a multi-document transaction guarantees both records or
  neither. On a standalone server, the service falls back to sequential writes with
  compensation (delete the workspace if membership creation fails).

### Request lifecycle for a workspace-scoped route

```
GET /api/workspaces/:workspaceId/members
  → requireAuth            (validates JWT, loads req.user)
  → validate params        (workspaceId is a 24-hex ObjectId)
  → requireWorkspaceMember (ACTIVE membership + ACTIVE workspace, or 404/403)
  → controller → service → WorkspaceMember.find({ workspaceId })
  → JSON response
```

## Active Workspace Strategy

- Workspace identity is carried in the **URL** for workspace CRUD
  (`/api/workspaces/:workspaceId/...`).
- Future workspace-owned resources will also accept an `X-Workspace-Id` header,
  resolved by the same `requireWorkspaceMember` middleware.
- The "active workspace" is **client-side UI state only** (React context +
  `localStorage` as a preference). It is never trusted for authorization.
- There is intentionally **no server-side `/switch`** endpoint: every request
  re-verifies membership, so switching is just frontend state plus a normal
  authenticated request. `GET /api/workspaces/:workspaceId` doubles as the secure
  validation call.

## Membership Lifecycle

```
INVITED ──accept──▶ ACTIVE ──suspend──▶ SUSPENDED
   │                   ▲                    │
   └──revoke──▶ (no row)                    └──activate──▶ ACTIVE
```

- Invitations live in `WorkspaceInvitation` (email may not be a User yet).
- Accepting creates/activates a `WorkspaceMember` and marks the invitation ACCEPTED.
- A suspended membership is denied by the middleware and excluded from listing.

## Invitation & Email Architecture (Module 2)

Invitations are persisted before they are emailed, and email delivery is treated as a
best-effort side effect rather than part of the database transaction.

### Email components

- `config/email.js` builds a **single cached Nodemailer transporter** from the SMTP
  environment variables (validates required config, pooled connections, TLS 1.2+,
  timeouts) and exposes `verifyEmailConnection()`. Reusing one transporter avoids a
  TCP/TLS/auth handshake per email.
- `services/email.service.js` exposes a provider-agnostic `sendEmail({ to, subject,
  html, text })`. Swapping Gmail SMTP for another provider means changing only
  `config/email.js`; invitation logic is untouched. It returns `{ success,
  messageId, accepted, rejected }` and throws a sanitized `EmailDeliveryError` on
  failure (never leaking SMTP details to clients).
- `templates/invitation.template.js` builds the responsive HTML and plain-text body
  from dynamic data, escaping all interpolated values and stripping CR/LF from the
  subject (header-injection defense). The accept link is
  `${APP_BASE_URL}/accept-invitation?token=<raw token>`.

Credentials come from `server/.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`,
`SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `APP_BASE_URL`) which is git-ignored.

### Invitation creation flow

```
POST /api/workspaces/:workspaceId/invitations
  → requireAuth → params/body validation → requireWorkspaceMember → OWNER/ADMIN
  → rate limiter
  → service.createInvitation
      → reject already-member / active pending invite
      → generate token (32 random bytes, hex), SHA-256 hash, expiresAt = now + 7d
      → insert WorkspaceInvitation (PENDING, tokenHash only)
      → build template → sendEmail (SMTP)
  → 201 { success, emailSent, message, invitation, [warning], [invitationToken: dev] }
```

The invitation stays `PENDING`; a successful send does **not** mark it accepted
(acceptance is a separate, authenticated action). If sending fails, the row is left
intact (`PENDING`) and the response is still `201` with `emailSent: false` plus a
`warning`; no duplicate is created and the owner can resend.

### Resend flow

```
POST /api/workspaces/:workspaceId/invitations/:invitationId/resend
  → requireAuth → params validation → requireWorkspaceMember → OWNER/ADMIN
  → rate limiter
  → service.resendInvitation (scoped to workspace)
      → only PENDING allowed (ACCEPTED / REVOKED rejected)
      → new token + hash, expiresAt renewed +7d, save (old token invalidated)
      → build template → sendEmail
  → 200 { success, emailSent, message, invitation, [warning], [invitationToken: dev] }
```

Rotating `tokenHash` on the same document guarantees at most one valid token and
never creates duplicate invitations. Delivery failure leaves the renewed invite
`PENDING` for another resend.

### Invitation lifecycle

```
                    resend (rotate token, renew expiry)
                    ┌──────────────────────────────┐
                    ▼                              │
   create ──▶ PENDING ──accept (email match)──▶ ACCEPTED ──▶ WorkspaceMember ACTIVE
                │  │
                │  └──revoke──────────────────▶ REVOKED
                │
                └──expire (past expiresAt)──▶ still PENDING but unusable;
                                              resend renews it
```

- `ACCEPTED` and `REVOKED` are terminal.
- Expired `PENDING` invitations are not swept by a job; the next invite/resend either
  revokes or renews them, and acceptance rejects expired tokens.
- The partial unique index `{ workspaceId, email } where status=PENDING` enforces one
  active invitation per recipient per workspace.

### Delivery reliability and rate limiting

- No queue/Redis at this scale: email is sent inline after the DB write. This keeps
  the stack simple; the trade-off is SMTP latency on the request path and a manual
  resend when delivery fails (which is supported).
- `express-rate-limit` throttles create and resend to 20 requests / 15 minutes per
  IP, returning `429` in the standard error shape. This reduces invite spam and SMTP
  abuse without per-user accounting yet.

### Security properties

- Raw tokens are never stored (hash only) and never logged; they are returned in API
  responses only when `NODE_ENV !== "production"`.
- The accept endpoint requires an authenticated user whose email equals the
  invitation email, so possessing or modifying the link is not sufficient to join.
- Accept errors are intentionally generic (`400`) for expired/used/revoked tokens to
  avoid disclosing invitation state.
- HTML email content escapes dynamic values; the subject strips CR/LF.
- Logs include recipient and SMTP error codes but never passwords or tokens.

## Role-Based Access Control (Module 3)

Module 3 adds a centralized permission layer on top of Module 2 memberships. It is
the **server-side security boundary**; frontend checks are only for user experience.

### Layers

- `modules/authorization/permissions.constants.js` - the single permission catalog
  (`resource:action` identifiers) plus tenant self-permissions.
- `modules/authorization/role-permissions.js` - role aliases, resource scopes, and the
  role → permission mapping. Unknown roles resolve to no permissions (deny by default).
- `modules/authorization/authorization.service.js` - pure helpers (`hasPermission`,
  `hasAllPermissions`, `hasAnyPermission`, `describeMembership`) that never read a
  frontend-supplied role.
- `middlewares/authorization.middleware.js` - `resolveWorkspace`,
  `requireWorkspaceMembership`, `requirePermission`, `verifyPropertyAccess`,
  `verifyUnitAccess`.
- `modules/properties/*` - `Property`, `PropertyAssignment`, full property CRUD,
  lifecycle routes, summary, and assignment management.
- `modules/units/*` - `Unit` CRUD, lifecycle transitions, and soft deletion.
- `modules/tenants/*` - `Tenant` model and `requireTenantAccess` guard.
- `modules/permissions/*` - `GET /api/permissions/me`.

### Role aliases

The database stores the Module 2 values to avoid a destructive migration. Module 3
maps them to business concepts:

| Stored role | Concept | Scope |
|---|---|---|
| `OWNER` | Workspace owner | `WORKSPACE` |
| `ADMIN` | Administrator | `WORKSPACE` |
| `MANAGER` | `PROPERTY_MANAGER` | `ASSIGNED_PROPERTIES` |
| `STAFF` | Staff | `ASSIGNED_PROPERTIES` |
| `VIEWER` | `PROPERTY_OWNER_VIEWER` | `ASSIGNED_PROPERTIES` |

### Role → permission matrix

`✓` = granted. ADMIN = every permission except `workspace:delete` and
`workspace:transfer_ownership`.

| Permission | OWNER | ADMIN | PROPERTY_MANAGER | STAFF | PROPERTY_OWNER_VIEWER |
|---|---|---|---|---|---|
| `workspace:read` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `workspace:update` | ✓ | ✓ | | | |
| `workspace:delete` | ✓ | | | | |
| `workspace:manage_members` | ✓ | ✓ | | | |
| `workspace:manage_roles` | ✓ | ✓ | | | |
| `workspace:transfer_ownership` | ✓ | | | | |
| `property:create` | ✓ | ✓ | | | |
| `property:read` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `property:update` | ✓ | ✓ | ✓ | | |
| `property:delete` | ✓ | ✓ | | | |
| `property:publish` | ✓ | ✓ | | | |
| `property:manage_assignments` | ✓ | ✓ | | | |
| `unit:create/update/delete` | ✓ | ✓ | ✓ | | |
| `unit:read` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `tenant:create/update/delete` | ✓ | ✓ | ✓ | | |
| `tenant:read` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `application:read` | ✓ | ✓ | ✓ | | |
| `application:review/approve/reject` | ✓ | ✓ | ✓ | | |
| `lease:create/update/terminate` | ✓ | ✓ | ✓ | | |
| `lease:read` | ✓ | ✓ | ✓ | | ✓ |
| `payment:read` | ✓ | ✓ | ✓ | | ✓ |
| `payment:record/update` | ✓ | ✓ | ✓ | | |
| `payment:manage` | ✓ | ✓ | | | |
| `maintenance:create` | ✓ | ✓ | ✓ | ✓ | |
| `maintenance:read` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `maintenance:assign/update` | ✓ | ✓ | ✓ | ✓ | |
| `maintenance:delete` | ✓ | ✓ | | | |
| `report:read` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `report:export` | ✓ | ✓ | | | |

The exact sets live in `role-permissions.js`; the matrix is a human-readable summary.

### Request authorization flow

```
authenticate            requireAuth: verify cookie JWT, load ACTIVE user
      ↓
resolveWorkspace        validate id; load workspace; 404 if missing
      ↓
requireWorkspaceMembership
                        load membership for (workspaceId, userId)
                        SUSPENDED → 403; not ACTIVE → 403; workspace not ACTIVE → 403
                        non-member → 404 (prevents enumeration)
      ↓
requirePermission(...)  resolve permissions from the stored role; all required
                        permissions must be held → else 403
      ↓
verifyResourceAccess    property must exist AND belong to workspaceId AND, for
                        assignment-scoped roles, have an ACTIVE PropertyAssignment
                        → else 404
      ↓
controller → service
```

### Resource-level authorization

Workspace permissions alone are not enough. `MANAGER`, `STAFF`, and `VIEWER` are
**assignment-scoped**: they only reach properties with an ACTIVE `PropertyAssignment`.
OWNER/ADMIN are `WORKSPACE`-scoped and reach every property.

- Property access always queries by `{ _id, workspaceId }` first, then checks the
  assignment for scoped roles. Cross-workspace ids and unassigned properties both
  return `404`.
- Listing properties for scoped roles first loads the caller's active assignments and
  restricts the property query to those ids.

### Property owner vs workspace owner

These are deliberately distinct:

- **Workspace owner** (`OWNER` membership) controls the workspace.
- **Property owner** is a real-world person who owns a building. The `Property.ownerUserId`
  field records them independently of who created or manages the record.
- **Managing organization** is the company workspace that operates the property.
- **Property manager / staff** are assigned operational users.

A property owner monitoring a company-managed property is represented as a `VIEWER`
membership (concept `PROPERTY_OWNER_VIEWER`) **plus** active `PropertyAssignment`
rows for their own properties. They receive read-only permissions and see only those
assignments. They never gain workspace administration.

### Tenant authorization

Tenants are **not** workspace members and are not added to `WorkspaceMember`. A
`Tenant` document links a `User` to a workspace and property. Access is derived from
`Tenant.userId === authenticated user`:

- `GET /api/tenant/me` lists only the caller's tenant records.
- `GET /api/tenant/:tenantId` queries `{ _id, userId }`, so guessing another id returns
  `404`.
- Future lease/payment/maintenance routes reuse the `requireTenantAccess` guard and
  must verify the child record belongs to `req.tenant`.

### Frontend vs backend authorization

- **Backend** is authoritative: it reloads the membership and recomputes permissions on
  every request, so role changes, suspensions, and revoked assignments take effect
  immediately. It never trusts a role, permission, `userId`, or `workspaceId` from the
  client.
- **Frontend** mirrors effective permissions for UX only. `PermissionProvider` calls
  `GET /api/permissions/me` whenever the active workspace or user changes, `<Can>`
  hides/disables actions, and route guards block pages. These are conveniences and never
  replace backend checks.

## Properties & Units (Module 4)

### Domain ownership

- A `Property` belongs to exactly one `Workspace` (`workspaceId`).
- A `Unit` belongs to exactly one `Property`; it stores both `workspaceId` and
  `propertyId`. Both ids are copied from the verified route params, never from the
  request body, so a unit cannot be moved across properties or tenants.
- `Property.ownerUserId` is the real-world owner and remains distinct from the
  workspace `OWNER` membership and from `createdBy`/`updatedBy`.
- Units are never embedded in the property document; they live in their own collection
  so future leases and payments can reference them and pagination stays bounded.

### Property lifecycle

```
ACTIVE ⇄ INACTIVE
   │         │
   └─────────┴──▶ ARCHIVED (terminal in Module 4)
```

- Creation accepts only `ACTIVE`/`INACTIVE`; it can never archive a property.
- `ARCHIVED` requires `property:delete` (not just `property:update`) and is rejected
  while any non-archived unit is `OCCUPIED` or `RESERVED`.
- Archiving is terminal here; there is no cascade delete of units or assignments.
- Management listings exclude `ARCHIVED` properties by default. They are returned only
  when the caller explicitly filters `?status=ARCHIVED`.
- Unit create/update/status/archive under an `ARCHIVED` property returns `409`.

### Listing lifecycle (separate from operational status)

```
DRAFT ⇄ UNLISTED ⇄ PUBLISHED
  └───────┴──────────┴──▶ ARCHIVED (terminal)
```

- `listingStatus` is independent of `status`, so a property can be operationally
  `INACTIVE` while its listing is `PUBLISHED`, or `ACTIVE` while `UNLISTED`.
- Creation accepts only `DRAFT`/`UNLISTED`; publishing or archiving requires the
  dedicated `PATCH /listing-status` endpoint and `property:publish`.
- An `ARCHIVED` property cannot transition to `PUBLISHED`.

### Unit lifecycle and soft deletion

```
AVAILABLE ──▶ RESERVED / OCCUPIED / MAINTENANCE / INACTIVE
RESERVED  ──▶ AVAILABLE / OCCUPIED / INACTIVE
OCCUPIED  ──▶ AVAILABLE / MAINTENANCE
MAINTENANCE ─▶ AVAILABLE / INACTIVE
INACTIVE  ──▶ AVAILABLE
```

- Creation accepts only `AVAILABLE`/`INACTIVE`/`MAINTENANCE`; `OCCUPIED` and
  `RESERVED` are outcomes of future lease/reservation workflows, not manual create
  choices.
- `DELETE /units/:unitId` is a soft delete: sets `isArchived: true` and `archivedAt`.
  No document is removed, preserving future lease/payment history.
- Archived units are hidden from listings and detail access (`404`). Deleting is
  blocked while the unit is `OCCUPIED` or `RESERVED`.
- Unit numbers are unique per property only among non-archived units, enforced by a
  partial unique index, so a soft-deleted number can be reused.

### Query and scoping conventions

- Request authorization always runs before list/detail services; `verifyPropertyAccess`
  scopes by workspace and active assignment, and `verifyUnitAccess` additionally
  queries `{ _id, workspaceId, propertyId, isArchived: false }`.
- Lists use a shared pagination helper: `page` (default 1), `limit` (default 20,
  max 100), `sort`, and `order` (`asc`/`desc`). Responses include `total`, `totalPages`,
  `hasNextPage`, and `hasPreviousPage`.
- Property search matches name/street/city; unit search matches `unitNumber`. Input is
  regex-escaped before use.
- Assignment-scoped roles only see properties with an ACTIVE `PropertyAssignment`, and
  unit lists inherit that property scope.

### Permission summary

| Action | Permission |
|---|---|
| List/read properties and units | `property:read` / `unit:read` |
| Create property | `property:create` |
| Update property fields / operational status | `property:update` |
| Archive property | `property:delete` |
| Change listing status | `property:publish` |
| Create/update unit | `unit:create` / `unit:update` |
| Archive unit | `unit:delete` |

Role checks remain server-side; `MANAGER` has unit create/update but not unit delete,
and `STAFF`/`VIEWER` are read-only for units.

## Frontend Structure

The frontend is a React + TypeScript SPA with a shared design-system layer. See
`docs/frontend-design-system.md` for tokens, component usage, and page conventions.

- `services/api.ts` - Axios instance with `withCredentials: true`.
- `services/auth.ts`, `services/workspaces.ts` - typed API calls (including invitation
  create/list/resend).
- `services/properties.ts`, `services/units.ts` - typed Module 4 API calls.
- `services/permissions.ts` - `GET /permissions/me` for the active workspace.
- `types/*` - shared frontend contracts matching backend serializers and pagination.
- `styles/tokens.css` - midnight navy/emerald palette, typography, spacing, radii,
  shadows, z-index, and light/dark semantic tokens.
- `styles/base.css`, `components.css`, `layout.css`, `pages.css` - global reset and
  centralized styling. Active pages avoid ad-hoc inline styles.
- `theme/ThemeProvider.tsx` - light/dark theme state, `localStorage` persistence under
  `rms-theme`, and system-theme follow until the user makes an explicit choice.
- `context/AuthProvider.tsx` - auth state + session restoration.
- `context/WorkspaceProvider.tsx` - workspace list, active workspace, creation.
- `context/PermissionProvider.tsx` - effective permissions/membership for the active
  workspace, refreshed on login, workspace switch, reload, and manual refresh.
- `components/ui/*` - reusable Button, Field, inputs, Card, Alert, Badge, PageHeader,
  Spinner/LoadingState, EmptyState, Avatar, Modal, ConfirmDialog, Pagination, and
  toast primitives.
- `components/layout/*` - `AppLayout`, `Sidebar`, `Topbar`, `WorkspaceSwitcher`,
  `UserMenu`, `BrandMark`, `AuthLayout`, and `FullPageLoader`.
- `components/Can.tsx` - permission-aware rendering (hide/disable actions). This is UX
  only; the backend still authorizes every request.
- `components/properties/*`, `components/units/*` - Module 4 forms and status badges.
- `components/guards.tsx` - `RequireWorkspaceMembership` (active membership) and
  `RequirePermission` route guards, with `/unauthorized` redirects.
- `AppErrorBoundary` - top-level React error state.
- `pages/Login.tsx`, `pages/Register.tsx`, `pages/AcceptInvitation.tsx` - auth and
  invitation UX. Accept-invitation prompts login/register while preserving the token.
- `pages/Workspaces.tsx` - portfolio list and workspace creation. Logout lives in the
  shared topbar user menu.
- `pages/WorkspaceDashboard.tsx` - tabbed Overview/Members/Invitations experience with
  permission-gated member actions and invite management.
- `pages/Properties.tsx` - paginated/searchable/filterable property management list.
- `pages/CreateProperty.tsx`, `pages/EditProperty.tsx` - create/edit property pages
  with permission-gated access.
- `pages/PropertyDetails.tsx` - property profile, unit summary, unit list/filter/
  pagination, inline unit create/edit, and status/archive controls. All mutating
  controls are gated with `<Can>`; the backend still authorizes every call.
- `pages/Unauthorized.tsx`, `pages/NotFound.tsx` - standalone error states.
- `App.tsx` - protected routes nested under `AppLayout`; `/unauthorized` and catch-all
  not-found routes are available. Workspace pages combine `ProtectedRoute` →
  `RequireWorkspaceMembership` → `RequirePermission`, so an unauthorized page cannot
  render even if linked directly.
- `utils/redirect.ts` - returns an internal-only redirect target after login/register.

Authentication state answers "who am I"; workspace state answers "which tenancy
am I currently viewing". They are separate contexts because a user can switch
workspaces without changing identity.

## Multi-Tenancy

Shared database, workspace-level isolation. Roles are workspace-scoped, so the
User model intentionally has no global role field. Within a workspace, access is
further narrowed by resource-level assignments for `MANAGER`/`STAFF`/`VIEWER`, and
tenants are isolated through their `Tenant.userId` link rather than membership.

## User Experiences

- Public marketplace
- Owner portal
- Manager portal
- Staff portal
- Tenant portal
