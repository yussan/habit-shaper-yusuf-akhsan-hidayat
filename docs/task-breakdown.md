# Habit Shaper — Task Breakdown

Implementation checklist for the coding test, ordered so that **all planning is complete and committed before application code**. See [architecture.md](./architecture.md) for decisions and [data-model.md](./data-model.md) for schema details.

> Deadline: **25 Nov 2026**. Commit frequently with meaningful messages so reviewers can follow the reasoning. Each phase below ends with a suggested commit message.

## Phase 0 — Planning (before code)

- [x] Write `docs/architecture.md`
- [x] Write `docs/data-model.md`
- [x] Write `docs/task-breakdown.md`
- [x] Set up GitHub Copilot project skills and repo instructions in `.github/`
- [ ] Finalize §4 Repository Structure in `docs/architecture.md` (currently `WIP`)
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

- [ ] Add `compose.yml` with `mysql` and `app` services, healthcheck, and volume
- [ ] Add `.env.example` with all variables from architecture §10
- [ ] Write the initial migration for all five tables and enums
- [ ] Add `plugins/db.ts` MySQL pool decoration and a startup migration runner
- [ ] Remove the in-memory `todoList` and its `PUT`/`DELETE` demo endpoints
- [ ] Commit: `feat: add MySQL, migrations, and database plugin`

**Exit criteria:** `docker compose up` boots a migrated database and the server connects.

## Phase 3 — Domain logic (pure, tested first)

- [ ] Implement `domain/streaks.ts`: build streak, clean-day streak, relapse reset
- [ ] Implement `domain/summary.ts`: scheduled days, weekly rate, missed days, partial weeks
- [ ] Implement `domain/goals.ts`: progress and derived status
- [ ] Unit-test missed days, unscheduled days, relapses, undo corrections, DST/timezone boundaries, future dates
- [ ] Commit: `feat: add pure streak and summary engine with tests`

**Exit criteria:** streak rules fully covered by unit tests with no HTTP/DB dependency.

## Phase 4 — API

- [ ] `plugins/auth.ts`: register, login, logout; Argon2/bcrypt hashing; `HttpOnly` session cookie
- [ ] `plugins/api/habits.ts`: habit CRUD, check-ins, relapses, summary
- [ ] `plugins/api/goals.ts`: goal CRUD with derived progress
- [ ] `plugins/api/dashboard.ts`: aggregated overview
- [ ] Zod validation for every body/query; consistent `{ data }` / `{ error }` envelope
- [ ] Ownership scoping on every query (`404` for foreign IDs)
- [ ] Integration tests against a disposable test database
- [ ] Commit: `feat: implement authenticated habit and goal API`

**Exit criteria:** all endpoints in architecture §7 pass integration tests.

## Phase 5 — SSR UI

- [ ] `client/context.ts`: SSR-safe Valtio store initializer
- [ ] `client/layouts/default.tsx`: shared shell and navigation
- [ ] `client/pages/index.tsx`: dashboard with streaks and weekly rates
- [ ] `client/pages/habits/`: list and detail pages with check-in/relapse actions
- [ ] `client/pages/goals.tsx`: goal management
- [ ] `getData` hooks for initial SSR data; typed `client/api/` wrapper for mutations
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
