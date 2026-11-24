# Habit Shaper — Task Breakdown

Implementation checklist for the coding test, ordered so that **all planning is complete and committed before application code**. See [architecture.md](./architecture.md) for decisions and [data-model.md](./data-model.md) for schema details.

> Deadline: **25 Nov 2026**. Commit frequently with meaningful messages so reviewers can follow the reasoning. Each phase below ends with a suggested commit message.

## Phase 0 — Planning (before code)

- [x] Write `docs/architecture.md`
- [x] Write `docs/data-model.md`
- [x] Write `docs/task-breakdown.md`
- [x] Set up GitHub Copilot project skills and repo instructions in `.github/`
- [x] Finalize §4 Repository Structure in `docs/architecture.md`
- [ ] Review all three docs against [requirements.md](./requirements.md) (PDF source of truth)
- [ ] Expand `.gitignore` (`.env*`, logs, `.DS_Store`, coverage)
- [ ] Rename package from `react-base-starter` to `habit-shaper`
- [ ] Replace placeholder `README.md` with setup/overview
- [ ] Commit: `docs: add architecture, data model, and task breakdown`

**Exit criteria:** three planning docs committed; no application code written yet.

## Phase 1 — Foundation

- [x] Add `tsconfig.json` and TypeScript dependencies
- [x] Rename `.js`/`.jsx` → `.ts`/`.tsx` (configs, server, and `client/`)
- [ ] Create `plugins/`, `domain/`, `migrations/` directories
- [x] Verify `pnpm typecheck`, `pnpm build`, and SSR dev server still work
- [ ] Commit: `chore: adopt TypeScript and scaffold server plugins`

**Exit criteria:** app builds and renders with TypeScript; structure matches architecture §4.

## Phase 2 — Data layer

- [x] Add `compose.yml` with `mysql` and `app` services, healthcheck, and volume
- [x] Install Prisma 7, `@prisma/client`, `@prisma/adapter-mariadb`, and `mariadb`
- [x] Initialize Prisma for MySQL (`prisma/schema.prisma`, `prisma7.config.ts`) and generate the client
- [x] Define all five tables and enums from `docs/data-model.md` in the Prisma schema
- [x] Add `.env.example` with `DATABASE_URL` (remaining variables to follow with auth/compose)
- [x] Add `lib/migrate.ts` runner and `prisma migrate deploy` startup step (production, or `RUN_MIGRATIONS=true` in dev)
- [ ] Add `lib/prisma.ts`-backed Fastify decoration for API plugins
- [x] Generate and apply the initial Prisma migration (`prisma/migrations/`)
- [x] Add `prisma/seed.ts` demo login + habits/logs/goals seeder and configure `prisma db seed`
- [x] Remove the in-memory `todoList` and its `PUT`/`DELETE` demo endpoints
- [x] Commit: `feat: add Prisma MySQL schema and database client`

**Exit criteria:** `docker compose up` boots a migrated database and the server connects.

## Phase 3 — Domain logic (pure, tested first)

- [ ] Implement `domain/streaks.ts`: build streak, clean-day streak, relapse reset
- [ ] Implement `domain/summary.ts`: scheduled days, weekly rate, missed days, partial weeks
- [ ] Implement `domain/goals.ts`: progress and derived status
- [ ] Unit-test missed days, unscheduled days, relapses, undo corrections, DST/timezone boundaries, future dates
- [ ] Commit: `feat: add pure streak and summary engine with tests`

**Exit criteria:** streak rules fully covered by unit tests with no HTTP/DB dependency.

## Phase 4 — API

- [x] `POST /api/auth/login`: route/handler/repository/model layers, Zod + bcrypt verification, SHA-256 session token in an `HttpOnly` cookie
- [x] `GET /api/habits`: Bearer-token auth middleware, `page`/`limit` load-more pagination, ownership-scoped query
- [x] `POST /api/habits`: Zod-validated creation with normalized daily/weekday schedules and ownership scoping
- [x] `GET /api/habits/:id`: ownership-scoped single habit for edit-form prefill
- [x] `PATCH /api/habits/:id`: partial updates with ownership scoping; `type` stays immutable
- [x] `DELETE /api/habits/:id`: soft archive with ownership scoping (no hard deletes)
- [x] `GET /api/dashboard`: single response with summary cards and ISO week chart; habits excluded because `GET /api/habits` owns them
- [x] `GET /api/goals`: goal list with derived progress/status, `habitId`/`status` filters, and shared habit-day math
- [x] `POST /api/goals`: Zod-validated creation with active-habit ownership check and derived initial progress/status
- [x] `PATCH /api/goals/:id`: partial update merged onto stored goal before full re-validation, ownership scoped
- [x] `DELETE /api/goals/:id`: ownership-scoped hard delete
- [x] `docs/api.md`: method/path, query parameters, payloads, success/error responses, and curl examples for the full v1 API surface
- [x] `POST /api/auth/register`: reuses the sign-up Zod schema, bcrypt hash, lowercase email, no email verification
- [x] `POST /api/auth/logout`: hashes the presented token with SHA-256, deletes the session, and expires the cookie
- [x] `POST`/`DELETE /api/habits/:id/check-ins` and `/relapses`: append-only add/remove logs with ownership, type, date, and conflict checks
- [ ] `GET /api/habits/:id/summary`: derived streak and daily/weekly breakdown

- [ ] `plugins/api/dashboard.ts`: aggregated overview
- [ ] Zod validation for every body/query; consistent `{ data }` / `{ error }` envelope
- [ ] Ownership scoping on every query (`404` for foreign IDs)
- [ ] Integration tests against a disposable test database
- [ ] Commit: `feat: implement authenticated habit and goal API`

**Exit criteria:** all endpoints in architecture §7 pass integration tests.

## Phase 5 — SSR UI

- [ ] `client/context.ts`: SSR-safe Valtio store initializer
- [x] `client/components/layout/MobileShell.tsx`: shared mobile shell for register and dashboard
- [x] `client/layouts/default.tsx`: mobile sign-in shell
- [x] `client/layouts/register.tsx`: auth variant of `MobileShell`
- [x] `client/layouts/dashboard.tsx`: app variant of `MobileShell` for `/me`
- [x] `client/pages/index.tsx`: sign-in page (kept at `/`)
- [x] `client/schemas/login.ts`: Zod schema for login (required email/password, email format) with per-field errors
- [x] `client/pages/me.tsx`: dashboard wired to `GET /api/dashboard` and `GET /api/habits`, limited to 3 habits, with API-backed Done toggles
- [x] `client/components/form/TextField.tsx`: reusable text field with optional Zod error display
- [x] `client/schemas/register.ts`: Zod schema for registration (required fields, email format, min password length, matching confirmation)
- [x] `client/components/form/SelectField.tsx`: select styled to match `TextField`, used by habit forms
- [x] `client/components/habit/HabitForm.tsx`: shared add/edit habit form used by both list and detail pages
- [x] `client/components/habit/HabitList.tsx`: reusable habit list with Done toggle and ellipsis menu (Edit/Delete)
- [x] `client/pages/habits/index.tsx`: API-backed habit list with create/archive, paginated load-more, and Done toggles
- [x] `client/pages/habits/[id].tsx`: edit form pre-filled from `GET /api/habits/:id` and saved with `PATCH`
- [x] `client/data/habits.ts`: shared schedule labels and presentation helpers
- [x] `client/pages/goals.tsx`: goal management wired to full goal CRUD API
- [x] `client/data/goals.ts`: shared goal metric/period/status labels
- [x] `client/components/goal/GoalForm.tsx`: add/edit goal form with linked-habit picker
- [x] `client/components/goal/GoalList.tsx`: goal list with progress bars and ellipsis Edit/Delete menu
- [x] `client/lib/api.ts` and `client/lib/useApi.ts`: typed same-origin fetch wrapper plus loading/error/success hooks
- [ ] Responsive layout, accessible controls (`alt`, `lang`, keyboard)
- [ ] Commit: `feat: build habit dashboard and management pages`

**Exit criteria:** full happy path works in the browser with SSR and hydration.

## Phase 6 — Hardening & delivery

- [ ] Replace raw error payloads with generic client responses; structured server logging
- [ ] Security review: validation, session expiry, cookie flags, rate limiting on auth
- [ ] CI: build, unit tests, integration tests, migration smoke test
- [ ] Final README with setup, architecture link, and design decisions
- [ ] Review commit history for clarity; squash only accidental noise
- [ ] Set repository to private, keep the exact name, invite the three reviewers
- [ ] Commit: `chore: harden, document, and prepare submission`

**Exit criteria:** clean CI, readable history, repo shared with reviewers before the deadline.

## Commit cadence guide

| When | Message shape |
| --- | --- |
| Planning complete | `docs: ...` |
| Tooling/structure | `chore: ...` |
| New capability | `feat: ...` |
| Fixes | `fix: ...` |
| Tests only | `test: ...` |

Small, single-purpose commits are preferred. Never commit `.env`, credentials, or build output.
