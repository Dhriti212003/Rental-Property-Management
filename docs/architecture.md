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
2. Validation middleware (`*.validation.js`) - validates and normalizes the body with Zod.
3. Auth middleware (`middlewares/auth.middleware.js`) - verifies the JWT cookie, loads the user, enforces ACTIVE status, attaches `req.user`.
4. Controller (`*.controller.js`) - handles HTTP concerns (status codes, cookies, response shape).
5. Service (`*.service.js`) - business logic and database access.
6. Model (`user.model.js`) - Mongoose schema and validation.
7. Error handling - not-found middleware for unmatched routes, centralized error middleware for all thrown errors.

## Authentication Flow

1. Client sends credentials to `POST /api/auth/login`.
2. Server verifies the password with bcrypt and checks `status === ACTIVE`.
3. Server signs a JWT containing only the user id in the `sub` claim (no role).
4. Server sets the JWT in an HTTP-only cookie (`rental_token`); the token is never returned in the body.
5. On page load the client calls `GET /api/auth/me`; the browser sends the cookie automatically.
6. Protected routes run the auth middleware, which verifies the token, reloads the user from the database, and checks that the user still exists and is ACTIVE.
7. Logout clears the cookie with the same options used when setting it.

## Frontend Structure

- `services/api.ts` - Axios instance with `withCredentials: true` so cookies are sent.
- `services/auth.ts` - typed auth API calls.
- `context/auth-context.ts` / `context/AuthProvider.tsx` - global auth state and session restoration.
- `pages/` - Login, Register, Dashboard.
- `App.tsx` - routing with protected and public-only route guards.

## Multi-Tenancy

Shared database with workspace-level data isolation. Roles are workspace-scoped
(Module 2), so the User model intentionally has no global role field.

## User Experiences

- Public marketplace
- Owner portal
- Manager portal
- Staff portal
- Tenant portal
