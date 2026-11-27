# Event & Ticket Booking Platform

A Node.js API for event organizers and attendees to create events and manage ticket bookings. Inventory changes use PostgreSQL transactions and row locks.

## Features

- Signup, login and JWT authorization
- Public event listing and search; organizer-owned event management
- Ticket booking and cancellation with capacity checks
- Consistent error responses and parameterized SQL

## Stack

Node.js 22 or 24, Express 5, TypeScript, PostgreSQL with native pg, bcrypt, jsonwebtoken, dotenv and tsx.

## Setup

1. Run `npm install`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your Neon connection string and `JWT_SECRET` to a secure random secret. Set `PORT` and `JWT_EXPIRES_IN` as needed.
3. Use a Neon connection string with `sslmode=verify-full` to verify the TLS certificate. Never commit `.env`.
4. Run `npm run dev`. The server connects and creates users, events and bookings with `CREATE TABLE IF NOT EXISTS`. Existing data is never reset. Existing tables must already have compatible columns and constraints; inspect and migrate incompatible schemas manually before starting.
5. For production: `npm run typecheck`, `npm run build`, then `npm start`.

Default address: http://localhost:5000.

## API

| Method | Path | Access |
| --- | --- | --- |
| POST | /api/v1/auth/signup | Public |
| POST | /api/v1/auth/login | Public |
| POST | /api/v1/events | Organizer |
| GET | /api/v1/events | Public; optional search query |
| GET | /api/v1/events/:id | Public |
| PATCH | /api/v1/events/:id | Event owner |
| DELETE | /api/v1/events/:id | Event owner |
| POST | /api/v1/bookings | Authenticated |
| GET | /api/v1/bookings | Authenticated |
| PATCH | /api/v1/bookings/:id/cancel | Booking owner |

Login returns a token. Send it as `Authorization: Bearer <token>` or `Authorization: <token>`. See [API_TESTING.md](API_TESTING.md) for examples and negative cases.

## Structure

```text
src/
  app.ts, server.ts
  config/index.ts   environment configuration
  db/index.ts       PostgreSQL pool and table initialization
  middleware/       authentication, request types and error handling
  modules/          auth, event and booking routes, controllers and services
  types/index.ts    shared role and authenticated user types
  utils/            response helper
```

