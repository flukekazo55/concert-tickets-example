# Concert Tickets Example

Next.js frontend + NestJS backend with a Docker Compose workflow.

## Stack

- Frontend: Next.js (App Router, TypeScript, Tailwind CSS)
- Backend: NestJS (TypeScript, `@nestjs/config`, Joi env validation)
- Orchestration: Docker Compose

## Run With Docker (Recommended)

```bash
docker compose up --build
```

Services:

- Frontend: http://localhost:3000
- Backend: http://localhost:3001/health

## Environment

Optional override files:

- `frontend/.env` (copy from `frontend/.env.example`)
- `backend/.env` (copy from `backend/.env.example`)

Main variables:

- `frontend/API_BASE_URL` (default `http://localhost:3001` for local non-Docker)
- `backend/PORT` (default `3001`)
- `backend/FRONTEND_ORIGIN` (default `http://localhost:3000`)

## Local Development (Without Docker)

Current framework versions require Node.js `>=20`.

```bash
cd backend && npm install && npm run start:dev
cd frontend && npm install && npm run dev
```
