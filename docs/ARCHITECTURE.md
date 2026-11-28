# Architecture

## Intended system

```text
React customer site / admin dashboard
        |
        | REST over HTTPS, JWT bearer tokens
        v
Spring Boot REST API
        |
        | Spring Data JPA / Flyway
        v
PostgreSQL
```

## Separation of concerns

- `frontend/src/pages/customer` — public and authenticated customer screens
- `frontend/src/pages/admin` — operational dashboard screens
- `frontend/src/components` — reusable common, layout, form, product, order, and dashboard UI
- `frontend/src/services` — typed API clients
- `backend/src/main/java/com/rodage/bakesync` — controllers, DTOs, services, repositories, entities, security, storage, and utilities
- `backend/src/main/resources/db/migration` — versioned Flyway migrations
- `database/documentation` — database design notes
- `docs` — cross-cutting documentation

## Operating model

- The bakery is pickup-only; there is no delivery subsystem.
- Roles are limited to `ADMIN` and `CUSTOMER`.
- Categories, products, variants, pricing, media, and business settings are database-driven.
- Inventory mutations are recorded as traceable stock movements.
- Payment success must be verified by the backend/provider webhook rather than by the browser.
