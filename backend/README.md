# Backend (NestJS)

NestJS API for concert CRUD + reservations + history.

## Features

- Health endpoint: `GET /health`
- Admin endpoints
  - `GET /admin/overview`
  - `GET /admin/history`
  - `GET /admin/reservation-history`
  - `POST /admin/concerts`
  - `DELETE /admin/concerts/:concertId`
- User endpoints
  - `GET /users/:userId/concerts`
  - `POST /users/:userId/concerts/:concertId/reserve`
  - `DELETE /users/:userId/concerts/:concertId/reserve`
  - `GET /users/:userId/reservation-history`

## Database

- PostgreSQL
- TypeORM entities
- TypeORM migrations for schema versioning

## Setup

```bash
cp .env.example .env
npm install
npm run migration:run
npm run start:dev
```

## Migration Commands

```bash
npm run migration:run
npm run migration:revert
npm run migration:show
```

For production image startup, migrations run automatically using:

```bash
npm run migration:run:prod
```

## Environment Variables

- `PORT`
- `FRONTEND_ORIGIN`
- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
