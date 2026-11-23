# Habit Shaper — Repository Instructions for Copilot

Habit Shaper is a coding-test project: a lightweight web app for build habits, break habits, and linked goals.

## Stack and shape

- React on the frontend; Node.js with TypeScript on the backend; MySQL for storage.
- Implemented as one deployable Fastify app using `@fastify/vite` + `@fastify/react` SSR, with file-based routes in `client/` and API plugins mounted under `/api` in the same process.
- The whole stack must run with `docker compose up` from the repository root, with automatic schema bootstrap on first boot. No local runtime or database install may be required.
- The current scaffold is plain JavaScript; TypeScript is the stated target. Migrate incrementally rather than rewriting unrelated files.

## Source of truth

Read these before changing behavior, and keep them in sync:

- [docs/requirements.md](../docs/requirements.md) — verbatim PDF requirements (scope)
- [docs/architecture.md](../docs/architecture.md) — design decisions (section 4 may be `WIP`; do not overwrite in-progress edits without asking)
- [docs/data-model.md](../docs/data-model.md) — schema and derived values
- [docs/task-breakdown.md](../docs/task-breakdown.md) — implementation phases and commit plan

## Working rules

- Planning documentation must be committed before application code. Commit frequently with meaningful messages using `docs:`, `chore:`, `feat:`, `fix:`, `test:` prefixes.
- Keep streak math as pure functions in `domain/`, independent of Fastify and MySQL. Derive streaks from the append-only log; never store mutable counters.
- Validate API input with Zod, scope every query by the authenticated `user_id`, return `404` for foreign IDs, and never send raw error objects to clients.
- Resolve "today" from the user's IANA timezone on the server; reject future dates.
- Never commit `node_modules`, build output (`client/dist`), `.env`, certs, or keys. `.env.example` with placeholders is the only env file in git.
- Keep the UI simple and clean. Prefer existing conventions over new libraries.
- If a requirement is ambiguous, ask rather than inventing behavior.
