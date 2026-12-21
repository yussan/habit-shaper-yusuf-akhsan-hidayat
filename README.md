# Habit Shaper

A lightweight web application for building positive habits, breaking negative ones, and tracking linked goals.

![thumbnail yussan habit sharper](https://raw.githubusercontent.com/yussan/habit-shaper-yusuf-akhsan-hidayat/refs/heads/main/client/assets/images/thumbnail%20-%20yussan%20-%20habit%20sharper.jpeg)

## About this project

Habit Shaper supports three core flows:

- **Build habits** — create a habit, mark daily completions, and see consecutive-day streaks plus weekly completion rates (including days missed).
- **Break habits** — track clean days (`Day 1`, `Day 2`, …) and reset the streak when a relapse is recorded.
- **Goals** — add, edit, and remove goals, each linked to a build or break habit.

This repository is being developed as a coding test for Datasaur.ai. The current code is a TypeScript `@fastify/react` monolith: a single Fastify server that serves SSR pages, the REST API, and Vite-built assets. The mobile UI and the REST API (auth, habits, check-ins/relapses, dashboard, and goals) are implemented.

See the [source requirements](docs/requirements.md) and [architecture](docs/architecture.md) for the full scope and design decisions.

## Prerequisites

- **Node.js** `^20.19.0` or `>=22.12.0` (developed on Node 22.13.1)
- **pnpm** 10 or later (`corepack enable` is the easiest way to install it)
- **Docker + Docker Compose** — enough to run the whole stack (`docker compose up --build`)
- **MySQL 8** — or Docker Compose for migrations and API persistence; the SSR UI still runs without it

Copy `.env.example` to `.env`. For a local app process connected to Compose MySQL, keep `DATABASE_URL` pointed at `127.0.0.1:3307`; the password must match `MYSQL_ROOT_PASSWORD`.

## Tech stack

| Layer | Technology |
| --- | --- |
| Language | TypeScript (strict), `.ts` / `.tsx` |
| Server | Fastify 5, `@fastify/vite` 10, `@fastify/react` 1 |
| Frontend | React 19, React Router 7, Vite 8 SSR |
| State | Valtio 2 |
| Head management | `@unhead/react` |
| Styling | Tailwind CSS 4, PostCSS |
| Database | MySQL 8 with Prisma ORM 7 (migrations and seed ready) |
| Package manager | pnpm |

## How to run

Install dependencies once:

```bash
pnpm install
```

### Development

When running the app with `pnpm dev` and MySQL in Docker, connect through the host-published port. The Compose hostname `mysql` only works from containers on the Compose network.

```bash
docker compose up -d mysql
pnpm migrate
```

The `.env.example` defaults match this setup (`127.0.0.1:3307`, password `habit_shaper`). If you override `MYSQL_HOST_PORT` or `MYSQL_ROOT_PASSWORD`, update `DATABASE_URL` to match. Run migrations again after changing the schema.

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

Override the login with `SEED_USER_EMAIL` and `SEED_USER_PASSWORD` in `.env`. Re-running the seed resets the password and replaces all demo habits, logs, and goals so the sample stays consistent. The UI reads and writes through the REST API using the HttpOnly session cookie.

During `pnpm dev`, migrations are skipped by default so UI work does not require a database. Set `RUN_MIGRATIONS=true` to run them on dev startup too.

### API

See the [API reference](docs/api.md) for endpoints, payloads, query parameters, responses, and curl examples.

### Docker Compose (recommended)

Docker Compose builds the app, starts MySQL 8, applies migrations, and seeds the demo account on first boot. The Compose project and app container are named `habit-sharper`.

```bash
docker compose up --build
```

Open **http://localhost:3000** and sign in with `demo@habitshaper.test` / `password123`.

Optional overrides, set in `.env` before starting Compose:

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_PORT` | `3000` | Host port for the app |
| `MYSQL_ROOT_PASSWORD` | `habit_shaper` | MySQL root password (use URL-safe characters) |
| `MYSQL_HOST_PORT` | `3307` | Host port for MySQL; 3307 avoids a local MySQL on 3306 |
| `SEED_USER_EMAIL` / `SEED_USER_PASSWORD` | demo values | First-boot demo login |
| `COOKIE_SECURE` | auto | Set to `true` only behind HTTPS/TLS; plain HTTP Docker stays insecure-by-necessity |

The container app always connects to `mysql://root:<MYSQL_ROOT_PASSWORD>@mysql:3306/habit_sharper`; no local `.env` `DATABASE_URL` is needed inside Docker. Data lives in the `habit-sharper_mysql-data` volume. Restarting keeps your data and skips seeding once any user exists.

```bash
docker compose down                 # stop the stack
docker compose down -v              # stop and delete the database volume
docker compose exec app pnpm db:seed # reset the demo data (destructive)
```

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
├── .env.example           # Connection string + Compose overrides template
├── compose.yml            # MySQL + app stack (port 3000)
├── Dockerfile             # Production image with migrations and first-boot seed
├── scripts/               # Docker entrypoint + empty-database check
├── prisma7.config.ts      # Prisma CLI config
├── server.ts              # Fastify entry point
├── vite.config.ts
├── tsconfig.json
└── package.json
```

Docker, migrations, and first-boot seeding are wired; the remaining work is tests/CI and SSR `getData`.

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
