# Setup

## Prerequisites

- Node.js 20+ and npm
- Java 21+ (JDK 21 recommended; the Maven compiler targets Java 21)
- A local PostgreSQL 15+ server (Docker Compose is optional)

## Repository folders

- `frontend/` — React, TypeScript, and Vite application
- `backend/` — existing Spring Boot Maven project
- `database/` — database documentation
- `docs/` — architecture and operational documentation

## Quick start on Windows

```powershell
.\start-bakesync.ps1
```

The script starts the existing local PostgreSQL cluster, the Spring Boot backend on `http://127.0.0.1:8080`, and the Vite frontend on `http://localhost:5173`. It does not create, reset, or delete database data. It reads `backend\.env`; that file is ignored by Git.

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

The dev server runs at `http://localhost:5173`. `VITE_API_BASE_URL` defaults to `/api`, so browser requests go through the Vite proxy to `http://127.0.0.1:8080`. Copy `.env.example` to `.env` only if you need to override that value.

## Backend

```powershell
cd backend
.\mvnw.cmd -B spring-boot:run
```

Copy `backend/.env.example` to `backend/.env` and set database, JWT, and CORS values before starting the service. Spring Boot loads `backend/.env` automatically through `LocalDotenvEnvironmentPostProcessor`; values in the real process environment still take precedence. Environment files are ignored by Git.

The backend requires a reachable PostgreSQL database and a JWT secret of at least 32 bytes. If either is missing, startup fails by design instead of running with an unsafe secret.

## Database

The existing local cluster in this environment is started by `start-bakesync.ps1` using `BAKESYNC_PG_DATA_DIR` from `backend\.env`. Flyway owns the schema and applies migrations from `backend/src/main/resources/db/migration` at backend startup. At startup the backend also restores any missing media files from `BAKESYNC_ASSETS_DIR` into `FILE_STORAGE_BASE_DIR`; existing valid files are never overwritten.

If you use Docker instead:

```powershell
docker compose up -d postgres
```

When using Docker or a different PostgreSQL server, update `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD` in `backend\.env` to match it. Do not change the database URL to a different empty database if you need to preserve existing data.
