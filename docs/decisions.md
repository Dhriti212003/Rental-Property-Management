# Architecture Decision Log

## Decision 001: Modular Monolith

Decision:
Use a modular monolith instead of microservices.

Reason:
The project is initially developed and deployed as one application. Modular
boundaries provide maintainability without microservice complexity.

## Decision 002: Shared Database Multi-Tenancy

Decision:
Use a shared MongoDB database with workspaceId on workspace-owned records.

Reason:
Allows individual owners and companies to use the same platform while enforcing
data isolation.

## Decision 003: Public Property Listings

Decision:
Separate property creation from public publishing.

Reason:
Owners can manage private properties and choose which properties are advertised.

## Decision 004: JWT in HTTP-only Cookie

Decision:
Store the JWT in an HTTP-only, SameSite=Lax cookie instead of localStorage.

Reason:
HTTP-only cookies are not readable by JavaScript, removing the main XSS
token-theft vector. Trade-off: cookies invite CSRF, mitigated by SameSite=Lax
(and, in cross-site production setups, SameSite=None; Secure plus CSRF tokens).

## Decision 005: Cookie Flags by Environment

Decision:
`secure` only when `NODE_ENV === "production"`; `sameSite` is `lax`.

Reason:
`Secure` requires HTTPS. Localhost ports are the same site, so lax cookies work
across the Vite and API ports in development.

## Decision 006: No Global Role on User

Decision:
Do not add a global `role` field to the User model.

Reason:
A user has different roles in different workspaces. Roles live on
`WorkspaceMember`. Authentication answers "who are you"; authorization answers
"what can you do here".

## Decision 007: JWT Holds Only the User Id

Decision:
Only the user id is in the `sub` claim.

Reason:
Small tokens, no stale authorization. Every protected request reloads the user
(and verifies membership) so suspension and role changes take effect immediately.

## Decision 008: Registration Does Not Set a Session Cookie

Decision:
`POST /register` only creates the account; the client then calls `/login`.

Reason:
Keeps registration and login responsibilities separate and matches the response
contract. The frontend logs in automatically after successful registration.

## Decision 009: Membership in a Separate Collection

Decision:
Model User ↔ Workspace as `WorkspaceMember` rather than embedding members in Workspace.

Reason:
Many-to-many with per-link attributes (role, status, joinedAt); avoids the 16 MB
document limit; keeps both query directions indexed; reduces write contention; and
lets a compound unique index enforce "one membership per user per workspace".

## Decision 010: Workspace Context via URL/Header, Not JWT

Decision:
Carry `workspaceId` in the URL (workspace CRUD) and, later, an `X-Workspace-Id`
header for workspace-owned resources. Do not put the active workspace in the JWT.

Reason:
Membership is re-verified on every request, so tokens never go stale and switching
workspaces does not require re-issuing tokens. No server-side `/switch` endpoint is
needed; the "active workspace" is a client-side preference only and never an
authorization decision.

## Decision 011: Transactions for Workspace Creation

Decision:
Create Workspace and its OWNER membership in a MongoDB transaction, with a
sequential-write fallback that deletes the workspace if membership creation fails.

Reason:
Prevents ownerless workspaces. Multi-document transactions require a replica set;
all Atlas clusters qualify, but a standalone server does not, hence the fallback.

## Decision 012: Hashed, Expiring Invitation Tokens

Decision:
Generate a 32-byte random token, store only its SHA-256 hash, expire in 7 days,
and require the accepting user's email to match the invitation email. Return the
raw token only outside production.

Reason:
A database leak should not expose usable tokens; expiry limits exposure; the email
match prevents a leaked link from being redeemed by a different account. A partial
unique index allows one pending invitation per email per workspace.

## Decision 013: Minimal Role Checks Now, Full RBAC in Module 3

Decision:
Module 2 only enforces "ACTIVE member", plus `OWNER`/`ADMIN` for invitations and
membership status changes. Fine-grained permissions are deferred.

Reason:
Enough to prevent unauthorized membership manipulation without prematurely
designing the full permission matrix.

Status: Superseded for authorization by Decisions 021–028 (Module 3). Module 2
routes now use the centralized permission middleware; the stored role values are
retained via aliases.

## Decision 014: Defer Company Profile Fields

Decision:
Do not add companyName/businessEmail/contactNumber/address to Workspace yet.

Reason:
They do not affect access control, would be empty for individual workspaces, and
their shape is not finalized. Add with a workspace-settings feature later.

## Decision 015: 404 for Non-Members

Decision:
Return `404` (not `403`) when a user requests a workspace they do not belong to.

Reason:
Returning `403` confirms the workspace exists, enabling enumeration. `404` reveals
nothing; `403` is reserved for known memberships that are suspended or lack a role.

## Decision 016: Nodemailer via a Reusable SMTP Transporter

Decision:
Send invitation email through a single cached Nodemailer transporter built from
environment variables, wrapped by a provider-agnostic `sendEmail()` and separate
HTML/text templates.

Reason:
A singleton avoids a TCP/TLS/auth handshake per email. Isolating SMTP in
`config/email.js` lets production swap Gmail for a transactional provider without
touching invitation logic, and templates keep presentation out of business logic.

## Decision 017: Persist First, Email as a Non-Fatal Side Effect

Decision:
Save the invitation as `PENDING` before sending. On send failure, keep the row and
return `201` with `success: true`, `emailSent: false` and a warning.

Reason:
The database is the source of truth; a transient SMTP error must not delete the
invitation or force a duplicate. Returning `201` prevents clients from retrying and
creating duplicates, while `emailSent: false` drives the resend affordance. A `502`
was rejected because it implies the resource was not created.

## Decision 018: Resend Rotates the Token on the Same Document

Decision:
Resend operates on an existing `PENDING` invitation: generate a new token/hash,
renew `expiresAt` +7 days, and save the same document. Reject `ACCEPTED`/`REVOKED`.

Reason:
Rotating `tokenHash` invalidates the previous link and guarantees a single valid
token, while updating in place avoids duplicate rows and respects the partial unique
index. A dedicated resend preserves intent (same recipient/role), unlike creating a
new invitation.

## Decision 019: Rate Limit Invitation Create/Resend

Decision:
Apply `express-rate-limit` at 20 requests / 15 minutes per IP to create and resend.

Reason:
Prevents abuse of email sending and audit noise. IP-based limiting is adequate at
this scale and protects unauthenticated bursts too; per-user quotas can come with the
full RBAC work.

## Decision 020: Dedicated Accept Route, Email Match Enforced Server-side

Decision:
The invite link targets a public React route `/accept-invitation?token=...`, which
prompts login/register (preserving the token via a sanitized `redirect` param) and
auto-accepts once authenticated.

Reason:
A single-purpose route keeps the flow testable without redesigning the workspaces UI.
Security stays server-side: the authenticated user's email must equal the invitation
email, so a forwarded or edited URL cannot grant access. Redirects are restricted to
internal paths to prevent open redirects.

## Decision 021: Centralized Permission Catalog, Deny by Default

Decision:
Define every permission once in `permissions.constants.js` and map roles to
permissions in `role-permissions.js`. Controllers call `requirePermission(...)`
rather than checking role strings. Unknown roles or unknown permission strings
resolve to "not allowed".

Reason:
Prevents drift and duplicated checks, makes adding permissions a one-file change,
and fails closed so a corrupt/future role cannot accidentally gain access. The
catalog is the only source of accepted permission identifiers; request bodies can
never introduce one.

## Decision 022: Role Aliases Instead of a Destructive Migration

Decision:
Keep stored roles `OWNER`/`ADMIN`/`MANAGER`/`STAFF`/`VIEWER` and map `MANAGER` →
`PROPERTY_MANAGER`, `VIEWER` → `PROPERTY_OWNER_VIEWER` in an alias layer.

Reason:
Modules 1 and 2 already reference these values (invitations, validation, existing
records). Aliasing avoids a risky data migration while letting Module 3 and the API
speak in explicit business concepts. `roleLabel` exposes the concept in responses.

## Decision 023: Workspace Roles and Resource Assignments Are Separate

Decision:
A membership role grants a permission set; a `PropertyAssignment` grants a specific
member access to a specific property. OWNER/ADMIN are workspace-scoped; MANAGER,
STAFF, and VIEWER are assignment-scoped.

Reason:
A `PROPERTY_MANAGER` may belong to a company workspace but should only touch the
buildings assigned to them. Encoding this in the role alone cannot express "which
properties", and encoding it only in assignments would ignore workspace-wide roles.
The two layers compose: role → what actions, assignment → which resources.

## Decision 024: Tenants Are Not Workspace Members

Decision:
Model tenants through the `Tenant` collection and its `userId` link. Do not create
`WorkspaceMember` rows for tenants.

Reason:
Tenants are customers of a workspace, not staff. Adding them as members would mix
them into member/role management and risk exposing workspace operations. Deriving
access from `Tenant.userId` keeps tenant access narrow (own records only) and
independent of workspace roles. Tenant endpoints skip workspace resolution.

## Decision 025: 404 for Out-of-Scope Resources

Decision:
Return `404` when a resource is outside the caller's workspace or assignment scope
(cross-workspace property, unassigned property, another tenant's record). Reserve
`403` for cases where the caller is known to belong but lacks a permission.

Reason:
Consistent with Decision 015. A `403`/`404` distinction based on existence would
let an attacker enumerate IDs across workspaces or tenants. `404` reveals nothing.

## Decision 026: Frontend Permissions Are UX Only

Decision:
`PermissionProvider` fetches `GET /permissions/me` for the active workspace and
`<Can>`/route guards use it to hide or block UI. The backend never trusts these.

Reason:
A hidden button is not a security control. The backend reloads membership and
recomputes permissions on every request, so frontend state can be treated as a
convenience that may go stale without ever granting access.

## Decision 027: Partial Unique Index for Active Assignments

Decision:
Enforce uniqueness on `{ workspaceId, propertyId, userId }` with a partial index
where `status: "ACTIVE"`, and revoke by setting `status: "REVOKED"`.

Reason:
Prevents duplicate active assignments at the database layer (race-safe) while keeping
an assignment history. A revoked row may be followed by a new active row. Revoked rows
are intentionally retained, so they are not deduplicated.

## Decision 028: Property Owner Is Distinct From Workspace Owner

Decision:
Record the real-world property owner on `Property.ownerUserId`, separate from the
workspace `OWNER` membership and from `createdBy`.

Reason:
A management-company workspace controls operations, but the building may belong to a
different person (e.g. Priya). Keeping the owner as a property field lets that person
monitor their properties via a read-only `VIEWER` membership plus assignments, without
confusing ownership of the workspace with ownership of the real estate.

## Decision 029: Keep `ownerUserId`; Split Listing From Operational Status

Decision:
Keep the existing `Property.ownerUserId` field name and add a separate
`listingStatus` (`DRAFT`/`UNLISTED`/`PUBLISHED`/`ARCHIVED`, default `UNLISTED`)
alongside operational `status` (`ACTIVE`/`INACTIVE`/`ARCHIVED`).

Reason:
Renaming `ownerUserId` would require a data migration for no functional gain; it
already captures the real-world owner distinct from the workspace `OWNER`. Operational
status answers "is this property managed?" while listing status answers "is it
advertised?", so a property can be `INACTIVE` and `PUBLISHED` or `ACTIVE` and
`UNLISTED`. Defaulting to `UNLISTED` prevents accidental public exposure.

## Decision 030: Creation Cannot Publish or Archive

Decision:
Property creation accepts only `ACTIVE`/`INACTIVE` and `DRAFT`/`UNLISTED`. Publishing
requires `PATCH /listing-status` + `property:publish`; archiving requires the status
endpoint + `property:delete`.

Reason:
Keeps create as a low-risk operation and separates privileges: a user with
`property:create` should not automatically gain public-publishing or destructive
rights. Dedicated endpoints also make audit intent explicit and avoid clients inferring
a listing state from the operational one.

## Decision 031: Units Live in Their Own Collection With Soft Delete

Decision:
Store units in a `Unit` collection keyed by `workspaceId` + `propertyId`. Delete is
soft (`isArchived`/`archivedAt`); enforce unit-number uniqueness with a partial unique
index where `isArchived: false`. Copy both parent ids from the verified route, never
from the body.

Reason:
Future leases/payments need a stable `unitId` and historical units, so hard deletion
would break references. A separate collection avoids the 16 MB embedded-array limit and
keeps pagination efficient. Copying ids server-side prevents cross-workspace moves. The
partial index prevents duplicate live numbers while allowing a number to be reused
after archival.

## Decision 032: Restrict Unit Creation Statuses and Encode Transitions

Decision:
Allow unit creation only as `AVAILABLE`/`INACTIVE`/`MAINTENANCE`, and enforce the
manual status transition map in `unit.constants.js`. `OCCUPIED`/`RESERVED` are reserved
for future lease/reservation workflows. Archiving is blocked for `OCCUPIED`/`RESERVED`
units.

Reason:
Allowing manual creation as `OCCUPIED` would fabricate a tenancy that has no lease
behind it. An explicit transition map keeps lifecycle rules in one place, returns a
predictable `409` on illegal moves, and leaves a clear seam for lease-driven
transitions later.

## Decision 033: Property Archiving Is Guarded and Terminal

Decision:
Property `ARCHIVED` requires `property:update` plus `property:delete`, is rejected
while any non-archived unit is `OCCUPIED`/`RESERVED`, and is terminal in Module 4. It
does not cascade-delete units or assignments. Archived properties are hidden from lists
unless `?status=ARCHIVED`.

Reason:
Archiving is destructive-adjacent and should be owner/admin-only even though routine
deactivation is a manager action. Blocking occupied/reserved units prevents orphaning
active tenancies, and a terminal state avoids ambiguous reactivation semantics. Retaining
children preserves history and future lease/payment references.

## Decision 034: Shared Pagination Contract and `req.validatedQuery`

Decision:
Use shared helpers for pagination (`page` default 1, `limit` default 20, max 100) and
regex escaping. Store validated query data in `req.validatedQuery` rather than
reassigning `req.query`.

Reason:
Express 5 exposes `req.query` as a read-only getter, so assigning parsed/coerced values
back to it silently fails. `req.validatedQuery` keeps Zod-first validation while making
the sanitized values explicit. Bounded limits prevent unbounded responses, and escaping
user search text prevents malformed/hostile regexes.

## Decision 035: CSS Tokens and React Primitives for the Frontend Design System

Decision:
Build the frontend design system from centralized CSS tokens/classes plus reusable
React primitives, with self-hosted Manrope and Lucide icons. Use a light/dark theme
stored under `rms-theme`, and keep backend/API/auth behavior unchanged.

Reason:
A token layer gives the existing app a consistent premium visual system without
introducing a UI framework or CSS-in-JS runtime. Reusable primitives make accessibility
and responsive behavior consistent across modules, while semantic tokens make dark mode
and future pages cheap to add. Self-hosted fonts and local icons avoid runtime CDN
dependencies; permission checks remain UX-only and server authorization stays
authoritative.

## Known Limitations / Deferred

- Email delivery is inline (no queue/retry); a failed send must be resent manually
  via the resend endpoint.
- Email deliverability depends on the SMTP provider (Gmail in development);
  production should use a transactional provider and a verified sending domain.
- No expiry sweep job; expired pending invitations are revoked or renewed lazily on
  the next invite/resend.
- RBAC covers workspace, property, unit, assignment, and tenant access. Lease,
  payment, application, and maintenance permissions are defined and mapped but their
  modules are not built yet (Module 5+).
- Unit `OCCUPIED`/`RESERVED` statuses currently have manual transitions pending the
  Lease module; future lease actions should drive those states instead.
- No public property-listing/marketplace endpoint or search exists yet; `listingStatus`
  is stored and permission-controlled but only the management API reads it. The
  property list is not exposed to unauthenticated users.
- Tenant child-record authorization (leases/payments/maintenance) is prepared through
  `requireTenantAccess`; only tenant profile access is exercised today.
- Ownership transfer is intentionally not exposed as an endpoint yet (owner-only
  permission exists in the catalog).
- `withTransaction` may retry its callback; workspace creation is not explicitly
  idempotent, which is acceptable for this module.
