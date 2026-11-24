# Habit Shaper — Architecture

## 1. Overview

Habit Shaper is a lightweight web application for:

- **Build habits** — positive habits the user wants to establish (e.g. "read 20 minutes").
- **Break habits** — negative habits the user wants to quit or reduce (e.g. "no smoking"), tracked as clean days with a streak that resets on a relapse.
- **Goals** — measurable targets linked to a specific build or break habit.

The app is a single Fastify server using `@fastify/react` for React server-side rendering, with file-based routes under `client/`. The same server serves the SSR pages, the REST API, and the Vite-built assets. Users register with email and password; there is no email verification in v1.

The project is written in **TypeScript** (`.ts` / `.tsx`) with strict type checking via `pnpm typecheck`. See [§12 Current State & Adoption Path](#12-current-state--adoption-path).

## 2. Goals & Non-goals

**Goals**

- Keep one deployable Fastify app: SSR pages, API, and static assets share one process and origin.
- One source of truth for habit history: an append-only daily log from which all streaks and summaries are derived.
- Deterministic streak math that can be unit-tested independently of HTTP and the database.
- Calendar-date-based tracking that stays correct across timezones and daylight saving changes.
- A single-command local environment (`docker compose up`) with automatic schema bootstrap.
- Clear ownership: every habit, log entry, and goal belongs to exactly one user.

**Non-goals (v1)**

- Email verification, password reset flows, OAuth, or multi-factor authentication.
- Social features, shared habits, leaderboards, or notifications.
- Native mobile apps, offline-first sync, or wearable integrations.
- Arbitrary habit schedules beyond daily and selected weekdays.
- Splitting the SSR app into separate frontend and backend services.

## 3. Tech Stack & Container Topology

| Layer | Technology |
| --- | --- |
| Server | Node.js + TypeScript, Fastify 5 |
| Rendering | `@fastify/vite` 10 + `@fastify/react` 1.x, Vite 8, React 19 |
| State | Valtio proxy state, seeded on the server and hydrated on the client |
| Validation | Zod for API request/response schemas |
| Database | MySQL 8 — users, habits, daily logs, goals, sessions |
| Persistence | Prisma ORM 7 with the MariaDB driver adapter for MySQL |
| Migrations | Prisma Migrate in `prisma/migrations/`, applied with `prisma migrate deploy` on startup |
| Orchestration | Root `compose.yml` with `app` and `mysql` services |

```mermaid
flowchart LR
    Browser --> App["app<br/>Fastify + @fastify/react<br/>SSR pages · REST API · assets"]
    App --> MySQL[("mysql<br/>persistent volume")]
    App -. "migrations on startup" .-> MySQL
```

- `app` is the single Node process: Fastify registers `@fastify/vite` with `renderer: '@fastify/react'`, which discovers pages/layouts under `client/` and serves both SSR HTML and hydration assets.
- API routes are ordinary Fastify plugins mounted under `/api` in the same process, so the browser uses one origin and the session cookie needs no cross-site configuration.
- `app` depends on `mysql` being healthy, then applies Prisma migrations with `prisma migrate deploy` before accepting traffic.
- All runtime configuration comes from environment variables declared in `.env.example`; no real `.env` file is committed.

## 4. Repository Structure

```
habit-shaper/
├── server.ts                    # Fastify entrypoint: SSR pages + REST API
├── vite.config.ts               # Vite used by @fastify/vite (client + SSR builds)
├── package.json / pnpm-lock.yaml
├── .env.example                 # placeholder DATABASE_URL; no real .env is committed
├── compose.yml / Dockerfile     # single `docker compose up` (planned)
├── prisma7.config.ts            # Prisma CLI config (loads .env, points to schema/migrations)
├── prisma/
│   ├── schema.prisma            # MySQL models matching docs/data-model.md
│   ├── seed.ts                  # demo user seeder (prints email + password)
│   └── migrations/              # Prisma Migrate history
├── generated/prisma/            # generated Prisma Client (gitignored; run `pnpm prisma:generate`)
├── domain/                      # pure derivation helpers
│   ├── dates.ts                 # timezone-aware calendar-date helpers
│   ├── habit-days.ts            # shared schedule / effective-log evaluation
│   ├── dashboard.ts             # summary cards and week chart from raw rows
│   └── goals.ts                 # goal progress and derived status
├── lib/
│   ├── prisma.ts                # server-only PrismaClient singleton + MariaDB adapter
│   └── migrate.ts               # prisma migrate deploy runner used at startup
├── routes/                      # Fastify route registration only
│   ├── auth.route.ts            # POST /api/auth/register, login, logout
│   ├── habits.route.ts          # GET (list/by id), POST, PATCH, DELETE /api/habits
│   ├── dashboard.route.ts       # GET /api/dashboard
│   └── goals.route.ts           # GET, POST, PATCH, DELETE /api/goals
├── handlers/                    # request validation, orchestration, HTTP responses
│   ├── auth.handler.ts
│   ├── habit.handler.ts
│   ├── dashboard.handler.ts
│   └── goal.handler.ts
├── middlewares/                 # request-level concerns (auth)
│   └── auth.middleware.ts       # Bearer token / session cookie → request.authUser
├── repositories/                # all Prisma queries; no HTTP concerns
│   ├── user.repository.ts
│   ├── session.repository.ts
│   ├── habit.repository.ts
│   ├── dashboard.repository.ts
│   └── goal.repository.ts
├── models/                      # DB shapes + safe API DTOs
│   ├── user.model.ts
│   ├── session.model.ts
│   ├── habit.model.ts
│   ├── dashboard.model.ts
│   └── goal.model.ts
├── docs/
│   ├── requirements.md          # PDF source of truth (read-only)
│   ├── api.md                   # Endpoint contracts, payloads, responses, curl examples
│   ├── architecture.md
│   ├── data-model.md
│   └── task-breakdown.md
└── client/
    ├── index.html               # mounts /$app/mount.js (absolute path for nested routes)
    ├── base.css                 # Tailwind v4 entry (`@import 'tailwindcss'` + @source)
    ├── assets/                  # static assets (logo.svg)
    ├── pages/                   # file-based routes discovered by @fastify/react
    │   ├── index.tsx            # / — sign in
    │   ├── register.tsx         # /register
    │   ├── me.tsx               # /me — dashboard
    │   ├── goals.tsx            # /goals
    │   └── habits/
    │       ├── index.tsx        # /habits
    │       └── [id].tsx         # /habits/:id — edit habit
    ├── layouts/                 # named `layout` exports referenced by pages
    │   ├── default.tsx          # auth shell
    │   ├── register.tsx
    │   └── dashboard.tsx
    ├── components/
    │   ├── layout/MobileShell.tsx  # shared mobile frame (auth/app variants)
    │   ├── form/                # TextField, SelectField, LoginForm
    │   ├── habit/               # HabitForm, HabitList
    │   └── goal/                # GoalForm, GoalList
    ├── data/                    # typed seed data + lookup helpers (demo only)
    │   ├── habits.ts
    │   └── goals.ts
    └── schemas/                 # Zod schemas — single source of truth for validation
        ├── login.ts             # loginSchema, LoginInput, LoginFieldErrors
        └── register.ts          # registerSchema, RegisterInput, RegisterFieldErrors
```

### `client/schemas/`

Validation lives in `client/schemas/`, one file per domain (`login.ts`, `register.ts`, `habit.ts`, `dashboard.ts`, and `goal.ts` today). Each file exports:

- a named `xSchema` built with Zod (e.g. `loginSchema`),
- input types inferred with `z.infer` (e.g. `LoginInput`),
- a field-error type for mapping issues to the UI (e.g. `LoginFieldErrors`).

Forms call `schema.safeParse(values)` and map `error.flatten().fieldErrors` to per-field messages with `aria-invalid` / `role="alert"`. Because this is a single SSR monolith, server route handlers can import the same schema from `client/schemas/` to validate request bodies, so client and server rules never drift. If the client is ever split into a separate package, move this directory to a shared workspace and update both import paths.

### Prisma setup

Prisma is configured for MySQL through `prisma/schema.prisma` and `prisma7.config.ts`. The schema mirrors [data-model.md](./data-model.md): snake_case tables via `@@map`, `BIGINT UNSIGNED` IDs, MySQL enums, `Json` schedules, and the `habit_logs` effective-state index. `generated/prisma/` is intentionally gitignored; regenerate it with `pnpm prisma:generate` after cloning or editing the schema.

`lib/prisma.ts` is the only server-side entrypoint: it validates `DATABASE_URL`, creates a `PrismaMariaDb` adapter, and reuses one `PrismaClient` across dev hot reloads. API plugins must import `prisma` from here rather than constructing their own client. Prisma Migrate replaces the earlier plan for hand-written SQL in a root `migrations/` folder; migration history lives in `prisma/migrations/`.

Migration commands:

- `pnpm db:migrate --name init` — create and apply a new migration while developing (requires a running MySQL).
- `pnpm migrate` / `pnpm db:deploy` — apply committed migrations only; safe for production/startup.
- `lib/migrate.ts` calls the deploy command at startup when `NODE_ENV=production`, or in development when `RUN_MIGRATIONS=true`. A failed migration aborts server startup before it accepts traffic.
- `pnpm db:seed` runs `prisma/seed.ts` (registered in `prisma7.config.ts`). It upserts the demo user with a bcrypt hash and prints the plaintext email/password. It then resets and recreates four demo habits (three build, one break), 24 dated `habit_logs` entries for streaks/relapses, and four goals spanning `streak_days`, `total_days`, and `weekly_rate`. Override the login with `SEED_USER_EMAIL` / `SEED_USER_PASSWORD`; re-running resets the password and all demo rows. The UI still uses `client/data/` until SSR `getData` is wired to the API.

## 5. Domain Model

| Entity | Purpose | Key fields |
| --- | --- | --- |
| `users` | Account and timezone settings | `id`, `email` (unique), `password_hash`, `timezone`, `created_at` |
| `sessions` | Opaque login tokens | `token_hash`, `user_id`, `expires_at`, `created_at` |
| `habits` | A build or break habit | `id`, `user_id`, `type` (`build`\|`break`), `name`, `schedule`, `archived_at` |
| `habit_logs` | Immutable daily events | `id`, `habit_id`, `date`, `kind` (`completion`\|`relapse`), `note`, `created_at` |
| `goals` | A target linked to one habit | `id`, `user_id`, `habit_id`, `metric`, `target_value`, `period`, `start_date`, `end_date` |

Rules:

- A habit has exactly one `type`. Build habits accept `completion` entries; break habits accept `relapse` entries. The database enforces this with a constraint on `(type, kind)`.
- `schedule` is either `daily` or a set of weekdays. Only **scheduled** dates count toward streaks and weekly rates. An unscheduled day is neither a success nor a miss.
- `habit_logs` is append-only. Deleting an entry creates a correction record rather than rewriting history; streak queries always read the effective log state.
- A goal references one habit owned by the same user. Deleting a habit archives its goals rather than silently orphaning them.

Streak and summary values are **derived at read time** from `habit_logs`; they are not stored as mutable counters. A nightly cache may be added later, but the log remains authoritative.

## 6. Core Flows

1. **Authentication** — User registers or logs in with email and password. The server verifies an Argon2/bcrypt hash and issues an opaque session token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. Every API request resolves the user from that token; there is no email verification in v1.
2. **Initial page load** — Fastify's per-request hooks create a route context and call the page's `getData` to fetch the user's habits and summaries from MySQL. The page is rendered to HTML on the server, and initial state is serialized for hydration. `client/context.ts` seeds the Valtio store from that state so client and server render the same markup.
3. **Build check-in** — User marks a habit complete for a date (default: today). The API upserts a `completion` log and returns the recomputed current streak and weekly summary. Marking a previously completed day undone is a correction operation.
4. **Break tracking** — User records a relapse with an optional note, or simply lets clean days accumulate. The current clean streak is the count of consecutive scheduled days with no relapse; recording a relapse resets the active streak, while the historical log is preserved.
5. **Goal management** — User creates, edits, and deletes goals linked to a build or break habit. Progress is computed from the habit's logs over the goal's period; status is derived (`active`, `achieved`, `missed`, `archived`).
6. **Dashboard** — The index route renders habits with current streaks, today's pending/completed state, and weekly completion rates from SSR data, so the UI needs no client-side streak math.

## 7. API Surface

See [api.md](./api.md) for the full request/response contract, payload examples, query parameters, and curl commands. All routes are mounted by Fastify plugins under `/api` and require a valid session except the auth routes.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create account |
| `POST` | `/api/auth/login` | Start session |
| `POST` | `/api/auth/logout` | End session |
| `GET`, `POST` | `/api/habits` | List habits / create habit |
| `GET`, `PATCH`, `DELETE` | `/api/habits/:id` | Read, update, archive habit |
| `POST`, `DELETE` | `/api/habits/:id/check-ins` | Record or undo a build completion for a date |
| `POST` | `/api/habits/:id/relapses` | Record a break-habit relapse |
| `GET` | `/api/habits/:id/summary?from=&to=` | Streak and daily/weekly breakdown |
| `GET`, `POST` | `/api/goals` | List goals with progress / create goal |
| `PATCH`, `DELETE` | `/api/goals/:id` | Update or delete goal |
| `GET` | `/api/dashboard` | Aggregated today + weekly overview |

Request bodies are validated with Zod schemas; responses use a consistent `{ data }` / `{ error: { code, message } }` envelope. Every query is scoped by the authenticated `user_id` — an ID belonging to another user returns `404`, never `403` with details.

Endpoints follow four layers: `routes/` registers the Fastify path, `handlers/` validates input and shapes the response, `repositories/` owns Prisma queries, and `models/` defines database shapes plus safe DTOs (e.g. BigInt ids become strings). Pure derivation helpers live in `domain/`. Protected routes use `middlewares/auth.middleware.ts` to resolve a Bearer token or session cookie to `request.authUser`. `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET` (list/by id), `POST`, `PATCH`, and `DELETE /api/habits`, `GET /api/dashboard`, and `GET`/`POST`/`PATCH`/`DELETE /api/goals` are implemented in this style; the remaining endpoints are still planned.

## 8. Streak & Summary Rules

**Build habits**

- `completed(date)` = a `completion` log exists for that scheduled date.
- **Current streak**: count consecutive scheduled dates with a completion, walking backward from today. If today is not yet complete, start from the most recent completed scheduled date no earlier than yesterday, so the streak does not break until a full scheduled day is missed.
- **Weekly completion rate**: `completed scheduled days / scheduled days` within an ISO week (Monday–Sunday). Missed days are `scheduled − completed`.

**Break habits**

- `clean(date)` = scheduled date with no `relapse` log.
- **Current clean streak**: count consecutive scheduled clean dates ending today (or yesterday if today has no relapse yet). A relapse on date `D` resets the active streak; counting resumes on the next scheduled date after `D`.
- The UI displays clean days as `Day 1`, `Day 2`, … derived from this count. Relapse history is never deleted.

**Goals** use the same primitives: `streak_days` (max consecutive), `weekly_rate` (percentage over a week), `total_days` (count over a period), or `max_relapses` (upper bound over a period).

## 9. Date, Timezone & Data Integrity

- Calendar dates are stored as MySQL `DATE` values in `YYYY-MM-DD` format, interpreted in the **user's IANA timezone** (`users.timezone`). Timestamps such as `created_at` are stored in UTC.
- "Today" is resolved server-side from the user's timezone, never from the browser's clock. A client may only supply a date equal to or older than that resolved today.
- Because entries are calendar dates rather than UTC instants, daylight saving transitions cannot shift a check-in into the wrong day.
- Unique constraints prevent duplicate `(habit_id, date, kind)` entries. Foreign keys and user-scoped queries prevent cross-account access.

## 10. Configuration & Secrets

| Variable | Used by | Purpose |
| --- | --- | --- |
| `MYSQL_ROOT_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` | mysql, app | Database bootstrap and credentials |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | app | Connection string |
| `SESSION_SECRET` | app | Token hashing / cookie signing |
| `PORT` | app | HTTP port (default `3000`) |
| `NODE_ENV` | app | `development` enables Vite middleware; `production` serves built assets |
| `FRONTEND_ORIGIN` | app | Allowed origin / cookie domain |

Secrets are injected at runtime via environment variables documented in `.env.example` and `README.md`. `.env`, `.env.*`, and secrets are gitignored; only the example template is committed. No credentials or API keys live in source control.

## 11. Key Assumptions & Edge Cases

- **Missed vs. unscheduled**: only scheduled days count as missed; an unscheduled day never breaks a streak.
- **Relapse timing**: a relapse recorded for a past date recomputes all affected streaks and summaries; history remains append-only.
- **Timezone changes**: changing `users.timezone` affects future "today" resolution; historical dates are left untouched.
- **Future dates**: rejected by validation.
- **Archived habits**: hidden from active lists and dashboard, but history and summaries remain queryable.
- **Hard deletes**: not exposed in v1; destructive operations archive instead.
- **Concurrency**: streak reads are derived from the log, so simultaneous check-ins cannot corrupt a stored counter. Duplicate submissions are absorbed by the unique constraint.
- **Partial weeks**: weekly rates for the current week use elapsed scheduled days up to today as the denominator, not the full week.
- **SSR hydration**: server and client must produce identical initial markup; state is seeded through `client/context.ts` and read via `useRouteContext()` / `useSnapshot()`.

## 12. Current State & Adoption Path

The repository is the `@fastify/react` starter scaffold converted to TypeScript. The static UI is in place (`/`, `/register`, `/me`, `/habits`, `/habits/:id`, `/goals`) with shared components in `client/components/`, demo data in `client/data/`, and Zod validation in `client/schemas/`. Prisma 7 is installed and configured for MySQL (`prisma/schema.prisma`, `prisma7.config.ts`, `lib/prisma.ts`) with its client generated locally, migrations applied, and demo data seeded. `POST /api/auth/register`, `POST /api/auth/login`, and `POST /api/auth/logout` are implemented with bcrypt hashing, an `HttpOnly` session cookie, and a raw Bearer token in the login response; registration has no email verification step. `GET` (list/by id), `POST`, `PATCH`, and `DELETE /api/habits` are implemented with Bearer/cookie auth, `page`/`limit` pagination, a single-habit read for edit forms, and Zod-validated create/update; delete is a soft archive. `GET /api/dashboard` returns derived streaks, weekly rate, and the week chart in one response, excluding habits. `GET`/`POST`/`PATCH`/`DELETE /api/goals` list goals with derived progress/status (`habitId`/`status` filters), create and update goals after validating ownership of an active habit, and hard-delete goals. The in-memory `todoList` sample endpoints remain. The remaining API endpoints, SSR `getData`, and Docker setup are still pending. The SSR monolith described in this document is the intended shape — it is **not** being replaced by a separate SPA + API deployment.

Steps to reach the target architecture:

1. Expand `.gitignore`, remove the misspelled `docs/architrecture.md` stub, and commit a clean baseline.
2. TypeScript foundation is in place (`tsconfig.json`, typed Fastify/Vite configs, `pnpm typecheck`).
3. Add `compose.yml` with MySQL, generate the initial Prisma migration, run `prisma migrate deploy` on startup, inject `lib/prisma.ts` into API plugins, and remove the in-memory `todoList`.
4. Implement auth, habit, log, and goal API plugins with Zod validation, plus the pure streak/summary module in `domain/`.
5. Replace the placeholder page with file-based routes for dashboard, habits, and goals; seed Valtio via `client/context.ts` and use route hooks for SSR data.
6. Add `compose.yml`, `.env.example`, structured logging, integration tests, and CI.

## 13. Testing & Quality

- **Unit tests** for the pure streak/summary functions, covering missed days, relapses, timezone boundaries, and partial weeks.
- **Integration tests** for each API plugin against a disposable test database, including ownership checks and validation failures.
- **Migration smoke test** on every container start and in CI.
- Structured request/error logging in Fastify; generic error responses to clients, with details only in server logs.
- Accessibility baseline (`alt`, `lang`, keyboard navigation) and responsive layouts in the React UI.
