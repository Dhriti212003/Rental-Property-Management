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
4. Workspace middleware (`middlewares/workspace.middleware.js`) - verifies an ACTIVE membership for the user + `workspaceId`, attaches `req.workspace` and `req.membership`; optional role gate.
5. Controller (`*.controller.js`) - HTTP concerns (status codes, cookies, response shape).
6. Service (`*.service.js`) - business logic and database access.
7. Model (`*.model.js`) - Mongoose schema, validation, and indexes.
8. Error handling - not-found middleware for unmatched routes, centralized error middleware for thrown errors.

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

## Frontend Structure

- `services/api.ts` - Axios instance with `withCredentials: true`.
- `services/auth.ts`, `services/workspaces.ts` - typed API calls.
- `context/AuthProvider.tsx` - auth state + session restoration.
- `context/WorkspaceProvider.tsx` - workspace list, active workspace, creation.
- `pages/Workspaces.tsx` - list, create, accept invitation, logout.
- `pages/WorkspaceDashboard.tsx` - workspace details, members, invitations.
- `App.tsx` - routing with protected / public-only guards.

Authentication state answers "who am I"; workspace state answers "which tenancy
am I currently viewing". They are separate contexts because a user can switch
workspaces without changing identity.

## Multi-Tenancy

Shared database, workspace-level isolation. Roles are workspace-scoped, so the
User model intentionally has no global role field.

## User Experiences

- Public marketplace
- Owner portal
- Manager portal
- Staff portal
- Tenant portal
