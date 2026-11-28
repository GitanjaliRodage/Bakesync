# API documentation

The API surface is implemented under `backend/src/main/java/com/rodage/bakesync/controller`.

This document will enumerate final routes, request bodies, response bodies, authorization requirements, and error codes as controllers are implemented.

General conventions:

- Base path: `/api`
- Authentication: `Authorization: Bearer <jwt>`
- Roles: `ADMIN`, `CUSTOMER`
- Request and response bodies: JSON
- Uploads: `multipart/form-data`
