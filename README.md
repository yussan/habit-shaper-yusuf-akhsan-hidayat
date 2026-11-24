# Habit Shaper

A lightweight web application for building positive habits, breaking negative ones, and tracking linked goals.

## About this project

Habit Shaper supports three core flows:

- **Build habits** — create a habit, mark daily completions, and see consecutive-day streaks plus weekly completion rates (including days missed).
- **Break habits** — track clean days (`Day 1`, `Day 2`, …) and reset the streak when a relapse is recorded.
- **Goals** — add, edit, and remove goals, each linked to a build or break habit.

This repository is being developed as a coding test for Datasaur.ai. The current code is a TypeScript `@fastify/react` monolith: a single Fastify server that serves SSR pages, the REST API, and Vite-built assets. The mobile UI and the first authenticated API endpoints are in place; the remaining habit/goal endpoints are planned in the documentation below.

See the [source requirements](docs/requirements.md) and [architecture](docs/architecture.md) for the full scope and design decisions.

## Prerequisites

- **Node.js** `^20.19.0` or `>=22.12.0` (developed on Node 22.13.1)
- **pnpm** 10 or later (`corepack enable` is the easiest way to install it)
- **Docker + Docker Compose** — required for the final containerized setup (planned; `compose.yml` is not added yet)
- **MySQL 8** — only needed for migrations and API persistence; the SSR UI still runs without it

Copy `.env.example` to `.env` and adjust `DATABASE_URL` before using database commands.

## Tech stack

| Layer | Technology |
| --- | --- |
| Language | TypeScript (strict), `.ts` / `.tsx` |
| Server | Fastify 5, `@fastify/vite` 10, `@fastify/react` 1 |
| Frontend | React 19, React Router 7, Vite 8 SSR |
| State | Valtio 2 |
| Head management | `@unhead/react` |
| Styling | Tailwind CSS 4, PostCSS |
| Database | MySQL 8 with Prisma ORM 7 (schema ready, not yet bootstrapped) |
| Package manager | pnpm |

## How to run

Install dependencies once:

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

The dev server starts at **http://localhost:3000** with Vite middleware and hot reload. TypeScript is executed directly with `tsx`; no separate compilation step is needed.

Type-check the project at any time:

```bash
pnpm typecheck
```

### Production build

```bash
pnpm build
```

This produces the client bundle and SSR server bundle under `client/dist/`.

### Run in production

Build first, then start:

```bash
pnpm build
pnpm start
```

`pnpm start` sets `NODE_ENV=production` and serves the built assets from `client/dist/` on **http://localhost:3000**. Production startup runs `prisma migrate deploy` before accepting requests.

### Database and migrations

Prisma is configured for MySQL in `prisma/schema.prisma`. The generated client is gitignored, so regenerate it after cloning or changing the schema:

```bash
pnpm prisma:generate
```

With MySQL reachable, create and apply the first migration:

```bash
pnpm db:migrate --name init
```

Apply already-committed migrations without creating new ones:

```bash
pnpm migrate
# same as: pnpm db:deploy
```

Seed a demo login:

```bash
pnpm db:seed
```

This upserts a user, prints the credentials, and creates demo habits, daily logs, and goals:

```
Email:    demo@habitshaper.test
Password: password123

Seeded demo habits
  - Morning meditation: 12-day completion streak · done today
  - Read 20 pages: 6-day completion streak · pending today
  - Exercise: 3 recent sessions · Mon/Wed/Fri schedule
  - No doomscrolling: 4 clean days · clean today

Seeded demo goals
  - Meditate 20 days: 12 / 20 days
  - Read 30 days: 6 / 30 days this month
  - 80% weekly completion: 80% target for the current week
  - 4 clean days: 4 / 4 clean days
```

Override the login with `SEED_USER_EMAIL` and `SEED_USER_PASSWORD` in `.env`. Re-running the seed resets the password and replaces all demo habits, logs, and goals so the sample stays consistent. The pages still render their built-in static demo data until the API/SSR data layer is connected.

During `pnpm dev`, migrations are skipped by default so UI work does not require a database. Set `RUN_MIGRATIONS=true` to run them on dev startup too.

### API

`POST /api/auth/login` is available. Send JSON with `email` and `password`; a successful response sets an `HttpOnly` session cookie and returns the raw token plus the public user:

```bash
curl -i -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@habitshaper.test","password":"password123"}'
```

`GET /api/habits` is protected. Send the returned token as a Bearer header and use `page`/`limit` for load-more pagination:

```bash
TOKEN='paste data.session.token from login'

curl -i -H "Authorization: Bearer $TOKEN" \
  'http://localhost:3000/api/habits?page=1&limit=20'
```

`GET /api/dashboard` returns the summary cards and weekly chart in one response. It deliberately omits habits — use `GET /api/habits` for those:

```bash
curl -i -H "Authorization: Bearer $TOKEN" \
  'http://localhost:3000/api/dashboard'
```

These endpoints are split into `routes/`, `handlers/`, `repositories/`, and `models/`; pure streak/date math lives in `domain/`, and auth resolution lives in `middlewares/`. Register/logout and the remaining habit/goal APIs are still planned.

### Containerized run (planned)

The requirements call for a single `docker compose up` from the repository root with automatic schema bootstrap. `compose.yml` has not been added yet; once it is, the exact commands will be documented here.

## Project structure

```
.
├── docs/                  # Requirements and planning documentation
├── client/                # Vite root: React pages, layouts, styles
│   ├── pages/             # File-based routes
│   ├── layouts/           # Shared layout
│   ├── components/        # Reusable UI
│   ├── data/              # Demo data and lookups
│   ├── schemas/           # Zod validation schemas
│   └── index.html         # SSR shell
├── domain/                # Pure date and dashboard derivation helpers
├── lib/                   # Server-only Prisma client and migration runner
├── routes/                # Fastify route registration
├── handlers/              # Validation, orchestration, HTTP responses
├── middlewares/           # Bearer token / session cookie auth
├── repositories/          # Prisma queries
├── models/                # DB shapes and safe API DTOs
├── prisma/                # Prisma schema, seeder, and migration history
├── generated/prisma/      # Generated client (gitignored)
├── types/                 # Ambient TypeScript declarations
├── .env.example           # Connection string template
├── prisma7.config.ts      # Prisma CLI config
├── server.ts              # Fastify entry point
├── vite.config.ts
├── tsconfig.json
└── package.json
```

Planned additions: `plugins/` (Fastify API), `domain/` (pure streak logic), and `compose.yml`.

## Documentation

- [Requirements (PDF copy)](docs/requirements.md)
- [API reference](docs/api.md)
- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [Task breakdown](docs/task-breakdown.md)

## Contributors

- **Yusuf Akhsan Hidayat** — author ([@yussan](https://github.com/yussan))

### Reviewers

- Karol Danutama — karol@datasaur.ai
- Dedy — dedy@datasaur.ai
- Darwin — darwin@datasaur.ai
