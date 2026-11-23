---
name: habit-shaper-delivery
description: 'Make Habit Shaper runnable with only Docker and Docker Compose. Use for compose.yml, MySQL first-boot migrations, .env.example, README setup commands, gitignore and secrets hygiene, CI, and final coding-test submission readiness.'
---

# Habit Shaper Delivery and Submission

## When to use

Docker setup, environment configuration, README instructions, repository hygiene, or final submission checks.

## Requirements from the PDF

- `docker compose up` from the repository root starts the entire stack; no local runtime or database install required.
- Schema bootstrap (migrations or seeds) runs automatically on first boot.
- `.env.example` provides placeholders; required variables are documented in `README.md` with exact commands.
- Exclude `node_modules`, build artifacts, and real secrets (`.env`, certs, keys).
- Commit source, documentation, configurations, and development artifacts so history shows how the result was reached.

## Procedure

1. Maintain a root `compose.yml` with `app` and `mysql` services. Give MySQL a healthcheck and persistent volume; make `app` wait for health, run migrations, then start listening.
2. Keep every runtime setting in environment variables. Reflect all of them in `.env.example` with safe placeholder values, and document them plus exact run commands in `README.md` (for example `docker compose up --build`, reset and test commands).
3. Verify `.gitignore` excludes `node_modules/`, `client/dist/`, `.env`, `.env.*`, logs, coverage, certs, and keys. Never stage a real secret.
4. Confirm a fresh checkout works with only Docker + Docker Compose installed: no `pnpm install`, no local Node, no local MySQL.
5. Check CI covers build, unit tests, integration tests, and a migration smoke test against an empty database.
6. For submission: confirm the private repository is named `habit-shaper-yusuf-akhsan-hidayat` unchanged, the three reviewers from the email are invited, planning docs were committed before code, and the commit history uses meaningful `docs:` / `chore:` / `feat:` / `fix:` / `test:` messages.
7. Report any unmet item explicitly rather than assuming readiness.

## Exit criteria

- `docker compose up` from a clean clone boots a migrated, working app.
- README contains exact commands; `.env.example` has placeholders only; no secrets or build output are tracked.
