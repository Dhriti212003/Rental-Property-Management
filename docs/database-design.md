# Database Design

## Implemented Entities

### User

Fields:

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, 2-80 chars |
| `email` | String | Required, unique, lowercase, trimmed, max 254 |
| `passwordHash` | String | Required, bcrypt hash, `select: false` (never returned by default) |
| `status` | String | Enum `ACTIVE` / `SUSPENDED`, default `ACTIVE` |
| `createdAt` | Date | Set automatically by `timestamps` |
| `updatedAt` | Date | Set automatically by `timestamps` |

Constraints:

- `email` has a unique index (also protects against duplicate registrations at the DB level).
- `passwordHash` uses `select: false` so queries must opt in with `.select("+passwordHash")`; this prevents accidental leaks in API responses.
- No global `role` field by design. Roles belong to `WorkspaceMember` (Module 2).

## Planned Entities

1. User (implemented)
2. Workspace
3. WorkspaceMember
4. Property
5. Unit
6. Tenant
7. Lease
8. Payment
9. MaintenanceRequest
10. RentalApplication
11. PropertyEnquiry
12. PropertyViewing
13. TenantInvitation
14. TenantAccessRequest

Detailed schemas and relationships will be documented as each module is implemented.
