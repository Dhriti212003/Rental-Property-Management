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

## Known Limitations / Deferred

- No email delivery for invitations (token is returned in dev only).
- No expiry sweep job; expired pending invitations are revoked lazily on re-invite.
- Full RBAC / permission matrix deferred to Module 3.
- `withTransaction` may retry its callback; workspace creation is not explicitly
  idempotent, which is acceptable for this module.
