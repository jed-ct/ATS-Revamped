# Alumni Tracer System — Revamped (`ATS-Revamped`)

Modernized monorepo rewrite of the UP Baguio Alumni Relations Office (ARO) Alumni Tracer System, separated cleanly into a **Next.js + TypeScript** frontend and a **Spring Boot 3 (Java 21)** backend skeleton backed by PostgreSQL.

## Repository Structure

```text
ATS-Revamped/
├── frontend/          # Next.js 15 (App Router) + TypeScript UI (exact visual parity)
├── backend/           # Spring Boot 3.4 (Java 21, Maven) backend skeleton + Flyway migrations
├── docs/              # OpenAPI 3.1 spec, REST API contract, and DB migration guide
└── docker-compose.yml # PostgreSQL 16 preloaded with backend/db/01-init.sql
```

## Quick Start (Frontend with Built-in Mock Data)

Until the Spring Boot endpoints are implemented, the frontend runs in `mock` mode by default using fixtures extracted directly from `backend/db/01-init.sql` (749 alumni records, addresses, educations, employments, chapters, and seeded news/gallery assets).

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Public Portal:** `/` (`/analytics`, `/news`, `/gallery`, `/survey`)
- **Admin Login:** `/admin/login`
  - **Email:** `aro.upbaguio@up.edu.ph`
  - **Password:** `AlumniRelationsOfficeUPB_admin2026`
- **Admin Portal:** `/admin` (`/admin/analytics`, `/admin/news`, `/admin/gallery`, `/admin/database`)

## Switching to the Spring Boot Backend

Once the REST endpoints documented in `docs/API_CONTRACT.md` and `docs/openapi.yaml` are implemented in `backend/`:

1. Start PostgreSQL:
   ```bash
   docker compose up -d db
   ```
2. Run Spring Boot:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
3. Point the frontend at Spring Boot in `frontend/.env.local`:
   ```env
   NEXT_PUBLIC_DATA_SOURCE=api
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
   ```
