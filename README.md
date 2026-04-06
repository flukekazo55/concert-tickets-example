# Concert Tickets Example

Full-stack concert tickets system using Next.js + NestJS + PostgreSQL.

## Features

- Admin
  - Create concerts (`name`, `description`, `total seats`)
  - Delete concerts
  - View history (create/delete/reserve/cancel events)
  - View reservation activity with user id
- User
  - View all concerts including sold-out concerts
  - Reserve exactly 1 seat per concert per user
  - Cancel reservation
- Infrastructure
  - PostgreSQL via Docker Compose
  - NestJS REST API
  - Database versioning via TypeORM migrations
  - Backend and frontend Dockerfiles

## Setup and Local Run

### Requirements

- Node.js >= 20
- Docker Desktop (for Docker run path)
- PostgreSQL >= 14 (only needed for non-Docker local development)

### Option A: Run with Docker (recommended)

```bash
docker compose up --build
```

Services:

- Frontend: http://localhost:3000
- Backend: http://localhost:3001/health
- PostgreSQL: `localhost:5432`

Stop services:

```bash
docker compose down
```

### Option B: Run locally without Docker

1. Configure backend:

```bash
cd backend
cp .env.example .env
npm install
npm run migration:run
npm run start:dev
```

2. Configure frontend in a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Environment Variables

Backend (`backend/.env`):

- `PORT` (default `3001`)
- `FRONTEND_ORIGIN` (default `http://localhost:3000`)
- `DB_HOST` (default `localhost`, use `db` in Docker)
- `DB_PORT` (default `5432`)
- `DB_USER` (default `postgres`)
- `DB_PASSWORD` (default `postgres`)
- `DB_NAME` (default `concert_tickets`)

Frontend (`frontend/.env`):

- `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:3001`)

## Architecture Overview

The application is split into three runtime components:

1. `frontend` (Next.js 16)
- Client UI for Admin and User workflows.
- Calls backend REST endpoints using `NEXT_PUBLIC_API_BASE_URL`.

2. `backend` (NestJS 11)
- Exposes REST APIs for admin and user operations.
- Main domain module: `TicketsModule` (controllers + service + entities).
- Global `ValidationPipe` enforces request DTO validation on incoming payloads.

3. `db` (PostgreSQL 16)
- Stores concerts, users, reservations, and activity logs.
- Schema is managed with TypeORM migrations.

High-level request flow:

1. User action from frontend triggers API call.
2. Backend controller validates payload and delegates to `TicketsService`.
3. Service performs business logic and persistence (including transactions for reserve/cancel).
4. Backend returns normalized response to frontend.
5. Frontend updates UI state and displays success/error feedback.

### API Summary

Admin endpoints:

- `GET /admin/overview`
- `GET /admin/history`
- `GET /admin/reservation-history`
- `POST /admin/concerts`
- `DELETE /admin/concerts/:concertId`

User endpoints:

- `GET /users/:userId/concerts`
- `POST /users/:userId/concerts/:concertId/reserve`
- `DELETE /users/:userId/concerts/:concertId/reserve`
- `GET /users/:userId/reservation-history`

## Libraries and Packages Used

Backend:

- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`: NestJS application framework.
- `@nestjs/config` + `joi`: environment configuration and validation.
- `@nestjs/typeorm`, `typeorm`: ORM integration and data access.
- `pg`: PostgreSQL driver.
- `class-validator`, `class-transformer`: DTO validation and transformation.
- `jest`, `ts-jest`, `supertest`: unit/e2e testing stack.

Frontend:

- `next`, `react`, `react-dom`: application framework and rendering.
- `typescript`: type safety.
- `tailwindcss` (via global CSS setup): styling utilities/base.

Infra:

- `docker-compose`: orchestrates frontend, backend, and database services.

## Unit Test Instructions

Backend tests (unit tests and controller tests):

```bash
cd backend
npm test
```

Run watch mode:

```bash
cd backend
npm run test:watch
```

Run coverage:

```bash
cd backend
npm run test:cov
```
