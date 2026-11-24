# Habit Shaper — Data Model

Column-level companion to [architecture.md](./architecture.md). Target database: **MySQL 8** (`utf8mb4`, InnoDB). Calendar dates are stored as `DATE` in `YYYY-MM-DD` and interpreted in the owning user's IANA timezone; instants (`created_at`, `expires_at`) are stored in UTC.

## 1. Entity relationships

```mermaid
erDiagram
    USERS      ||--o{ SESSIONS    : has
    USERS      ||--o{ HABITS      : owns
    USERS      ||--o{ GOALS       : sets
    HABITS     ||--o{ HABIT_LOGS  : records
    HABITS     ||--o{ GOALS       : targets
```

Every row in `habits`, `habit_logs`, `goals`, and `sessions` is reachable from exactly one `users` row. There are no shared or global entities.

## 2. Tables

### `users`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | `BIGINT UNSIGNED` | no | PK, auto-increment |
| `email` | `VARCHAR(255)` | no | Unique, normalized to lowercase |
| `password_hash` | `VARCHAR(255)` | no | Argon2id or bcrypt hash; never plaintext |
| `timezone` | `VARCHAR(64)` | no | IANA name, default `UTC`; defines "today" |
| `created_at` | `TIMESTAMP` | no | UTC, default `CURRENT_TIMESTAMP` |
| `updated_at` | `TIMESTAMP` | no | UTC, auto-updated |

### `sessions`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | `BIGINT UNSIGNED` | no | PK |
| `token_hash` | `CHAR(64)` | no | Unique SHA-256 of the opaque cookie token |
| `user_id` | `BIGINT UNSIGNED` | no | FK → `users.id`, `ON DELETE CASCADE` |
| `expires_at` | `DATETIME` | no | UTC; reject expired sessions |
| `created_at` | `TIMESTAMP` | no | UTC |

The raw token exists only in the `HttpOnly` cookie; the database stores only its hash.

### `habits`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | `BIGINT UNSIGNED` | no | PK |
| `user_id` | `BIGINT UNSIGNED` | no | FK → `users.id`, `ON DELETE CASCADE` |
| `type` | `ENUM('build','break')` | no | Immutable after creation |
| `name` | `VARCHAR(120)` | no | User-facing label |
| `description` | `TEXT` | yes | Optional |
| `schedule` | `JSON` | no | `{"kind":"daily"}` or `{"kind":"weekdays","days":[1,3,5]}` (1 = Monday … 7 = Sunday) |
| `color` | `VARCHAR(16)` | yes | UI hint, e.g. `#ff80ff` |
| `archived_at` | `DATETIME` | yes | `NULL` = active; soft delete |
| `created_at` | `TIMESTAMP` | no | UTC |
| `updated_at` | `TIMESTAMP` | no | UTC, auto-updated |

Index: `(user_id, archived_at)`. Only scheduled dates count toward streaks and weekly rates; unscheduled days are ignored.

### `habit_logs`

Append-only event log. An entry is never mutated; undo operations insert a compensating row with `action = 'remove'`.

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | `BIGINT UNSIGNED` | no | PK |
| `habit_id` | `BIGINT UNSIGNED` | no | FK → `habits.id`, `ON DELETE CASCADE` |
| `date` | `DATE` | no | Calendar date in the user's timezone |
| `kind` | `ENUM('completion','relapse')` | no | Must match the habit's `type` |
| `action` | `ENUM('add','remove')` | no | Default `add`; `remove` undoes the latest active event |
| `note` | `VARCHAR(500)` | yes | Typically used for relapses |
| `created_at` | `TIMESTAMP` | no | UTC; ordering key for effective state |

Index: `(habit_id, date, kind, created_at)`.

**Effective state rule:** for a given `(habit_id, date, kind)`, take the row with the greatest `created_at` (tie-broken by `id`). The event is active only if that row's `action = 'add'`. All streak and summary calculations read effective state, never raw rows.

### `goals`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | `BIGINT UNSIGNED` | no | PK |
| `user_id` | `BIGINT UNSIGNED` | no | FK → `users.id`, `ON DELETE CASCADE` |
| `habit_id` | `BIGINT UNSIGNED` | no | FK → `habits.id`, `ON DELETE RESTRICT` (archive the habit first) |
| `metric` | `ENUM('streak_days','weekly_rate','total_days','max_relapses')` | no | What is measured |
| `target_value` | `INT UNSIGNED` | no | Days, count, or percentage (0–100 for `weekly_rate`) |
| `period` | `ENUM('weekly','monthly','overall')` | no | Evaluation window |
| `start_date` | `DATE` | no | Inclusive |
| `end_date` | `DATE` | yes | Inclusive; `NULL` = open-ended |
| `created_at` | `TIMESTAMP` | no | UTC |
| `updated_at` | `TIMESTAMP` | no | UTC, auto-updated |

Index: `(user_id, habit_id)`.

## 3. Enums summary

| Enum | Values |
| --- | --- |
| Habit type | `build`, `break` |
| Log kind | `completion`, `relapse` |
| Log action | `add`, `remove` |
| Goal metric | `streak_days`, `weekly_rate`, `total_days`, `max_relapses` |
| Goal period | `weekly`, `monthly`, `overall` |
| Schedule kind | `daily`, `weekdays` |

## 4. Derived values (not persisted)

| Concept | Derivation |
| --- | --- |
| `completed(date)` | Active `completion` event for that scheduled date |
| `clean(date)` | Scheduled date with no active `relapse` event |
| `current_streak` | Consecutive scheduled completed dates back from today (or yesterday if today is pending); clean days for break habits |
| `weekly_rate` | `active days / scheduled days` in an ISO week; partial current weeks use elapsed scheduled days |
| `days_missed` | `scheduled days − active days` |
| `goal.status` | `active`, `achieved`, `missed`, or `archived`, computed from progress vs. `target_value` over `period` |

Because these are derived, simultaneous writes cannot corrupt a stored counter. See [architecture.md §8](./architecture.md#8-streak--summary-rules) for the full streak rules.

## 5. Invariants

1. `habit_logs.kind = 'completion'` only when the habit is `build`; `'relapse'` only when `break`. Enforced in the repository layer and covered by integration tests.
2. No log may have a `date` in the future relative to today in the user's timezone.
3. A goal's `habit_id` must reference a habit owned by the same `user_id`.
4. Archived habits are excluded from active lists and the dashboard but retain queryable history.
5. Authenticated queries are always scoped by `user_id`; a foreign ID returns `404`.
6. No hard deletes are exposed through the API; removal means setting `archived_at` or inserting a `remove` event.

## 6. Migration notes

- Migrations are managed by Prisma Migrate and live in `prisma/migrations/` as ordered, forward-only history; `prisma migrate deploy` runs before the server accepts traffic.
- The initial Prisma schema already declares all five tables and enums; generate the first migration with `pnpm db:migrate --name init` once MySQL is reachable.
- A migration smoke test must run against an empty MySQL instance in CI and on container startup.
