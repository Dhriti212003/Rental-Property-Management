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
