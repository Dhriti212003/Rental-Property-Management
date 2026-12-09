# Architecture Decision Log

## Decision 001: Modular Monolith

Decision:
Use a modular monolith instead of microservices.

Reason:
The project is initially developed and deployed
as one application. Modular boundaries provide
maintainability without microservice complexity.

## Decision 002: Shared Database Multi-Tenancy

Decision:
Use a shared MongoDB database with workspaceId
on workspace-owned records.

Reason:
Allows individual owners and companies to use
the same platform while enforcing data isolation.

## Decision 003: Public Property Listings

Decision:
Separate property creation from public publishing.

Reason:
Owners can manage private properties and choose
which properties are advertised to prospective tenants.

## Decision 004: JWT in HTTP-only Cookie

Decision:
Store the JWT in an HTTP-only, SameSite=Lax cookie instead of localStorage.

Reason:
HTTP-only cookies are not readable by JavaScript, which removes the main
XSS token-theft vector seen with localStorage. `withCredentials` on the client
and `credentials: true` in CORS make the cookie flow work.

Trade-offs:
Cookies are sent automatically, so CSRF becomes a concern. `SameSite=Lax`
blocks the cookie on cross-site POSTs by default. If the frontend and API are
served from different sites in production, we either set `SameSite=None;
Secure` and add CSRF tokens, or serve both from the same site.

## Decision 005: Cookie Flag Differences by Environment

Decision:
`secure` is enabled only when `NODE_ENV === "production"`; `sameSite` is `lax`.

Reason:
`Secure` cookies require HTTPS, which local development on `http://localhost`
does not provide. Localhost ports are still the same site, so `lax` cookies
work across the Vite (5173) and API (5000) ports during development.

## Decision 006: No Global Role on User

Decision:
Do not add a `role` field to the User model.

Reason:
A user can belong to multiple workspaces with different roles. Roles are
modeled on `WorkspaceMember` in Module 2. Authentication only answers
"who are you"; authorization answers "what can you do in this workspace".

## Decision 007: JWT Holds Only the User Id

Decision:
Put only the user id in the `sub` claim; do not embed roles or profile data.

Reason:
Keeps tokens small and avoids stale authorization data. Every protected
request reloads the user (and later the workspace membership) from the
database, so suspension and role changes take effect immediately.

## Decision 008: Registration Does Not Set a Session Cookie

Decision:
`POST /register` only creates the account and returns the public user. The
frontend then calls `/login` to establish the session.

Reason:
Keeps registration and login responsibilities separate and matches the
documented response contract. The frontend still gives a seamless one-click
experience by logging in automatically after a successful registration.
