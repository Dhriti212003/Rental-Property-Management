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
