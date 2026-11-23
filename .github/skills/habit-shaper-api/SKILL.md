---
name: habit-shaper-api
description: 'Add or change Habit Shaper Fastify API routes, SSR data hooks, authentication, and Valtio state. Use for /api endpoints, register/login/logout, habit CRUD, check-ins, relapses, goals, dashboard, getData, hydration, Zod validation, and ownership scoping.'
---

# Habit Shaper API and SSR Wiring

## When to use

Adding or modifying endpoints, request validation, session auth, SSR page data, or client state hydration.

## References

- [Architecture §4 structure, §6 flows, §7 API surface](../../../docs/architecture.md)
- [Data model tables and invariants](../../../docs/data-model.md)

## Architecture to preserve

- One Fastify process: `@fastify/vite` + `@fastify/react` serves SSR pages from `client/pages/**` and API plugins from `plugins/api/**` under `/api`.
- Page routes are file-based. `getData` supplies initial SSR data; `client/context.ts` seeds Valtio so server and client render identical markup.
- Zod validates request bodies and queries. Responses use `{ data }` or `{ error: { code, message } }`.

## Procedure

1. Confirm the endpoint contract against architecture §7 before coding. Do not invent new routes without updating the docs via the `habit-shaper-planning` skill.
2. Add the route in the matching `plugins/api/` module (or `plugins/auth.ts` for sessions). Register it in the server entry point.
3. Resolve the authenticated user from the session cookie. Sessions store only a hash of the raw token; cookie flags are `HttpOnly`, `Secure`, `SameSite=Lax`.
4. Validate all input with Zod, including the date format `YYYY-MM-DD` and rejection of future dates relative to the user's timezone.
5. Scope every query by `user_id`. A habit or goal owned by another user returns `404`, never `403` with details.
6. Delegate streak/summary work to pure functions from `domain/`. Never implement the rules again inside a route.
7. Return generic error responses to clients; log details on the server only.
8. For SSR pages, fetch initial data in `getData` and seed state through `client/context.ts`; read it via `useRouteContext()` / `useSnapshot()`.
9. Add integration tests against a disposable MySQL test database covering success, validation failures, and cross-user access. Commit with `feat:` or `test:` as appropriate.

## Anti-patterns

- `reply.send({ error })` with raw exception objects
- Routes that trust a `user_id` supplied by the client
- Fetching all initial data in `useEffect` when `getData` can SSR it
- Duplicating streak math in a route or component
