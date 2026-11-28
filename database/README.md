# Database directory

This directory holds database-level documentation that is independent of application code.

- `documentation/` — schema and operational design notes
- Versioned schema SQL lives in `backend/src/main/resources/db/migration` so Flyway can apply it with the application.

Do not hand-edit an existing migration after it has been applied to a shared environment. Add a new versioned migration instead.
