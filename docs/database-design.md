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

## Why Membership Is a Separate Collection

- It is a many-to-many relationship with **per-link attributes** (role, status, joinedAt).
- Unbounded embedded arrays risk the 16 MB document limit.
- Both query directions stay cheap and indexed.
- Concurrent member updates touch one small document, not a shared Workspace.
- A compound unique index enforces duplicate prevention at the database level.

## Planned Entities (future modules)

Property, Unit, Tenant, Lease, Payment, MaintenanceRequest, RentalApplication,
PropertyEnquiry, PropertyViewing, TenantInvitation, TenantAccessRequest.

Workspace-owned records will carry `workspaceId` and be queried only within a
verified workspace context.
