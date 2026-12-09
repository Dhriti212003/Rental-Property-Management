# API Documentation

## Base URL

`/api`

All responses are JSON. Authentication uses an HTTP-only cookie named
`rental_token` that is set by the login endpoint.

## Error format

Validation and error responses use a consistent shape:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Invalid email" }]
}
```

`errors` is only present for validation failures.

## Health Check

### GET /health

Checks whether the backend API is running.

- Auth: none
- Response: `200 OK`

```json
{ "success": true, "message": "Rental Management API is running" }
```

## Authentication

### POST /auth/register

Creates a new user account.

- Auth: none
- Body:

```json
{ "name": "Dhriti", "email": "dhriti@example.com", "password": "StrongPassword123" }
```

- Flow: validate body (Zod) -> check email not taken -> hash password (bcrypt, cost 12) -> create user -> return public user.
- Response: `201 Created`

```json
{
  "success": true,
  "message": "Account created successfully",
  "user": { "id": "...", "name": "Dhriti", "email": "dhriti@example.com", "status": "ACTIVE", "createdAt": "..." }
}
```

- Errors:
  - `400` validation failed (missing/invalid fields, password < 12 chars or > 72 bytes)
  - `409` email already registered

### POST /auth/login

Authenticates a user and sets the auth cookie.

- Auth: none
- Body:

```json
{ "email": "dhriti@example.com", "password": "StrongPassword123" }
```

- Flow: validate body -> find user by email (include passwordHash) -> bcrypt compare -> check status ACTIVE -> sign JWT -> set HTTP-only cookie -> return public user.
- Response: `200 OK`

```json
{
  "success": true,
  "message": "Logged in successfully",
  "user": { "id": "...", "name": "Dhriti", "email": "dhriti@example.com", "status": "ACTIVE", "createdAt": "..." }
}
```

- Errors:
  - `400` validation failed
  - `401` invalid email or password (same message for both)
  - `403` account suspended

### GET /auth/me

Returns the currently authenticated user.

- Auth: required (cookie)
- Response: `200 OK`

```json
{ "success": true, "user": { "id": "...", "name": "Dhriti", "email": "...", "status": "ACTIVE", "createdAt": "..." } }
```

- Errors:
  - `401` missing, invalid, or expired token
  - `403` account not active

### POST /auth/logout

Clears the authentication cookie.

- Auth: none (must work even with an expired token)
- Response: `200 OK`

```json
{ "success": true, "message": "Logged out successfully" }
```

## Protected Test Route

### GET /test/protected

Confirms that the auth middleware protects routes.

- Auth: required (cookie)
- Response: `200 OK`

```json
{ "success": true, "message": "You accessed a protected route", "user": { "id": "...", "name": "...", "email": "..." } }
```

- Errors: `401` missing/invalid/expired token; `403` inactive account.
