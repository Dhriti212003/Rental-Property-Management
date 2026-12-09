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

Invitation tokens are generated server-side (32 random bytes, hex), stored only as a
SHA-256 hash, and expire after 7 days. In non-production environments the raw token
is returned in the response for testing; in production it must be delivered by email.

### POST /workspaces/:workspaceId/invitations
- Auth: required + `OWNER`/`ADMIN`
- Body:

```json
{ "email": "manager@example.com", "role": "MANAGER" }
```

`role` is one of `ADMIN`/`MANAGER`/`STAFF`/`VIEWER`.

- Flow: reject if the email is already a member or a valid pending invitation
  exists → generate token/hash/expiry → store invitation → respond with metadata
  (and `invitationToken` outside production).
- Response `201`:

```json
{
  "success": true,
  "message": "Invitation created successfully",
  "invitation": { "id": "...", "email": "manager@example.com", "role": "MANAGER", "status": "PENDING", "expiresAt": "..." },
  "invitationToken": "<dev only>"
}
```

- Errors: `400`, `401`, `403`, `409` already a member / pending invitation.

### GET /workspaces/:workspaceId/invitations
Lists pending invitations. Auth: `OWNER`/`ADMIN`. `200 { invitations }`.

### DELETE /workspaces/:workspaceId/invitations/:invitationId
Revokes a pending invitation. Auth: `OWNER`/`ADMIN`. `200`. Errors: `400` not
pending, `404` not found.

### POST /invitations/accept
Accepts an invitation for the currently authenticated user.

- Auth: required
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

- Errors: `400` invalid/expired token, `401`, `403` email mismatch, `404` workspace
  unavailable, `409` already a member.
