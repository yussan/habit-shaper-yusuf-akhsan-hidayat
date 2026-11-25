# Habit Shaper API

HTTP contract for the Fastify API mounted under `/api`. All examples use the local development server at `http://localhost:3000`.

> **Status:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET` (list and by id), `POST`, `PATCH`, and `DELETE /api/habits`, `POST`/`DELETE` check-ins and relapses for habits, `GET /api/dashboard`, and `GET`/`POST`/`PATCH`/`DELETE /api/goals` are implemented. The remaining endpoints below are the planned v1 contract and are labelled **Planned**; their payloads and responses show the intended shape.

## Conventions

- **Content type:** `application/json` for requests and responses.
- **Base URL:** `http://localhost:3000` in development.
- **Authentication:** protected endpoints accept `Authorization: Bearer <token>` from login, or the equivalent `habit_shaper_session` cookie. `POST /api/auth/logout`, `GET` (list and by id), `POST`, `PATCH`, and `DELETE /api/habits`, habit check-ins/relapses, `GET /api/dashboard`, and `GET`/`POST`/`PATCH`/`DELETE /api/goals` are the implemented protected endpoints; the rest are still planned.
- **Envelope:**
  - Success: `{ "data": ... }`
  - Error: `{ "error": { "code": "...", "message": "...", "fieldErrors"? } }`
- **IDs** are strings in JSON (the database uses `BIGINT UNSIGNED`).
- **Dates** are `YYYY-MM-DD` calendar dates in the signed-in user's timezone. Timestamps are ISO-8601 UTC.
- **Schedules** are either `{ "kind": "daily" }` or `{ "kind": "weekdays", "days": [1,3,5] }` where `1` = Monday and `7` = Sunday.
- **Status codes:** `200` success, `201` created, `400` validation, `401` unauthenticated, `404` not found / foreign ID, `409` conflict.

### Common error shapes

Validation error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "fieldErrors": {
      "email": "Email is required",
      "password": "Password is required"
    }
  }
}
```

Unauthenticated (protected endpoints):

```json
{
  "error": { "code": "UNAUTHORIZED", "message": "Sign in required" }
}
```

Not found / foreign ID (never reveals that another user owns the row):

```json
{
  "error": { "code": "NOT_FOUND", "message": "Habit not found" }
}
```

## Implemented endpoints

### `POST /api/auth/login`

Start a session. Public endpoint.

**Query parameters:** none.

**Sample payload**

```json
{
  "email": "demo@habitshaper.test",
  "password": "password123"
}
```

**Success — `200 OK`**

Sets an `HttpOnly` cookie:

```http
set-cookie: habit_shaper_session=<token>; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800
```

`Secure` is added automatically when the request arrives over HTTPS, or when `COOKIE_SECURE=true` is set. Plain-HTTP Docker on localhost therefore receives a usable cookie without `Secure`.

Response body. The `token` is the same value as the cookie and is returned once so clients that prefer `Authorization: Bearer <token>` can use it when protected endpoints are wired:

```json
{
  "data": {
    "session": {
      "token": "QUWySuIuMUgGLxsG32poT9YVkOyrdCVPAQ9fHi6v2zY",
      "tokenType": "Bearer",
      "expiresAt": "2026-12-01T20:36:45.000Z"
    },
    "user": {
      "id": "1",
      "email": "demo@habitshaper.test",
      "timezone": "UTC"
    }
  }
}
```

Only the SHA-256 hash of this token is stored in `sessions`; the raw token is never persisted.

**Errors**

`400 Bad Request` — missing/invalid fields:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid login payload",
    "fieldErrors": {
      "email": "Email is required",
      "password": "Password is required"
    }
  }
}
```

`401 Unauthorized` — wrong email or password. The same response is used for an unknown email so accounts cannot be enumerated:

```json
{
  "error": { "code": "INVALID_CREDENTIALS", "message": "Invalid email or password" }
}
```

**Sample curl**

```bash
curl -i -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@habitshaper.test","password":"password123"}'
```

Use `-b cookies.txt` on later requests to send the session cookie, or copy the `data.session.token` value into an `Authorization: Bearer` header.

### `GET /api/habits`

List active habits for the signed-in user, newest first, with load-more pagination. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Query parameters**

| Name | Required | Values | Description |
| --- | --- | --- | --- |
| `page` | no | integer >= `1` | Page number; default `1`. |
| `limit` | no | integer `1`–`100` | Items per page; default `20`. |
| `date` | no | `YYYY-MM-DD` | Day used to derive each habit's `done` flag; defaults to today in the signed-in user's timezone. |

**Success — `200 OK`**

```json
{
  "data": {
    "page": 1,
    "limit": 5,
    "date": "2026-11-24",
    "total": 4,
    "totalPages": 1,
    "hasMore": false,
    "habits": [
      {
        "id": "12",
        "name": "No doomscrolling",
        "type": "break",
        "schedule": { "kind": "daily" },
        "description": "No endless scrolling after bedtime.",
        "color": "#f43f5e",
        "archivedAt": null,
        "createdAt": "2026-11-24T20:28:53.000Z",
        "done": true
      }
    ]
  }
}
```

Only one habit is shown above for brevity; the seeded demo user currently has four.

**Field notes**

- `done` is the effective success state for `data.date`: an active completion for a `build` habit, or no active relapse for a `break` habit. It comes from the append-only log state, so undo operations flip it immediately.

**Errors**

`401 Unauthorized` — missing, invalid, or expired token:

```json
{
  "error": { "code": "UNAUTHORIZED", "message": "Sign in required" }
}
```

`400 Bad Request` — invalid pagination:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters",
    "fieldErrors": { "limit": "Too big: expected number to be <=100" }
  }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -H "Authorization: Bearer $TOKEN" \
  'http://localhost:3000/api/habits?page=1&limit=5'
```

### `GET /api/dashboard`

Everything needed for the dashboard screen in one response: the three summary cards and the current ISO week chart. Habits are intentionally **not** included — load them with `GET /api/habits`. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Query parameters**

| Name | Required | Format | Description |
| --- | --- | --- | --- |
| `date` | no | `YYYY-MM-DD` | Day to render; defaults to today in the signed-in user's timezone. |

**Success — `200 OK`**

```json
{
  "data": {
    "date": "2026-11-24",
    "timezone": "UTC",
    "summary": {
      "buildStreak": 12,
      "cleanStreak": 4,
      "weeklyRate": 86,
      "scheduledDays": 7,
      "activeDays": 6,
      "missedDays": 1
    },
    "week": {
      "from": "2026-11-23",
      "to": "2026-11-29",
      "completedDays": 1,
      "partialDays": 1,
      "missedDays": 0,
      "futureDays": 5,
      "idleDays": 0,
      "days": [
        {
          "date": "2026-11-23",
          "label": "M",
          "state": "done",
          "scheduled": 4,
          "active": 4,
          "rate": 100
        },
        {
          "date": "2026-11-24",
          "label": "T",
          "state": "partial",
          "scheduled": 3,
          "active": 2,
          "rate": 67
        },
        {
          "date": "2026-11-25",
          "label": "W",
          "state": "future",
          "scheduled": 4,
          "active": 0,
          "rate": 0
        }
      ]
    }
  }
}
```

Only three week days are shown above for brevity; the API always returns all seven.

**Field notes**

- `summary.buildStreak` / `summary.cleanStreak` — highest current streak among active build / break habits. Unscheduled days are skipped.
- `summary.weeklyRate` — `activeDays / scheduledDays` for elapsed days in the ISO week, rounded to a whole percentage. `scheduledDays` and `activeDays` count habit-days, not calendar days.
- `week.days[].state` — `done`, `partial`, `missed`, `future`, or `idle`. Use `state` for styling and `rate` for bar height; no CSS classes are returned.
- `week.days[].active` — successful habit-days. A break habit is successful on a day without an active relapse; future days are always `0`.
- Archived habits are excluded. Streaks and rates read effective log state, so a `remove` event undoes the matching `add`.

**Errors**

`401 Unauthorized` — missing, invalid, or expired token:

```json
{
  "error": { "code": "UNAUTHORIZED", "message": "Sign in required" }
}
```

`400 Bad Request` — invalid `date`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters",
    "fieldErrors": { "date": "Use a valid YYYY-MM-DD date" }
  }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -H "Authorization: Bearer $TOKEN" \
  'http://localhost:3000/api/dashboard?date=2026-11-24'
```

### `GET /api/goals`

List goals with progress and status derived from the linked habit's effective logs. Protected endpoint. Goals can also be created, updated, and deleted through the endpoints below.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Query parameters**

| Name | Required | Values | Description |
| --- | --- | --- | --- |
| `habitId` | no | numeric habit id | Only goals linked to this habit. |
| `status` | no | `active`, `achieved`, `missed` | Filter by derived status. |

**Success — `200 OK`**

```json
{
  "data": {
    "goals": [
      {
        "id": "12",
        "habitId": "12",
        "habitName": "No doomscrolling",
        "name": "4 clean days",
        "metric": "streak_days",
        "targetValue": 4,
        "period": "monthly",
        "startDate": "2026-11-01",
        "endDate": "2026-11-30",
        "progress": 4,
        "status": "achieved"
      },
      {
        "id": "11",
        "habitId": "9",
        "habitName": "Morning meditation",
        "name": "80% weekly completion",
        "metric": "weekly_rate",
        "targetValue": 80,
        "period": "weekly",
        "startDate": "2026-11-23",
        "endDate": "2026-11-29",
        "progress": 100,
        "status": "achieved"
      },
      {
        "id": "10",
        "habitId": "10",
        "habitName": "Read 20 pages",
        "name": "30 days logged",
        "metric": "total_days",
        "targetValue": 30,
        "period": "monthly",
        "startDate": "2026-11-01",
        "endDate": "2026-11-30",
        "progress": 6,
        "status": "active"
      }
    ]
  }
}
```

Only three goals are shown above for brevity; the seeded demo user currently has four.

**Field notes**

- `name` is generated from `metric` and `targetValue` because the `goals` table has no display-name column.
- `metric: streak_days` → current streak of the linked habit; `weekly_rate` → this ISO week's rate for that habit; `total_days` → successful habit-days between `startDate` and `endDate`/today; `max_relapses` → active relapse days in the same range.
- `status` is `achieved` when the target is met (`progress <= targetValue` for `max_relapses`, otherwise `progress >= targetValue`), then `missed` if `endDate` has passed, otherwise `active`.
- Progress reads effective log state, so a `remove` event undoes the matching `add`. Unscheduled days are skipped.

**Errors**

`401 Unauthorized` — missing, invalid, or expired token:

```json
{
  "error": { "code": "UNAUTHORIZED", "message": "Sign in required" }
}
```

`400 Bad Request` — invalid filter:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters",
    "fieldErrors": {
      "status": "Invalid option: expected one of \"active\"|\"achieved\"|\"missed\""
    }
  }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -H "Authorization: Bearer $TOKEN" \
  'http://localhost:3000/api/goals?status=achieved'
```

### `POST /api/habits`

Create an active habit for the signed-in user. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Query parameters:** none.

**Sample payload**

```json
{
  "name": "Learn Mandarin",
  "type": "build",
  "schedule": { "kind": "weekdays", "days": [1, 3, 5] },
  "description": "Practice for 15 minutes",
  "color": "#8b5cf6"
}
```

`schedule` also accepts the form-friendly shorthands `"daily"` and `"weekdays"` (Monday–Friday). The stored value is always `{ "kind": "daily" }` or `{ "kind": "weekdays", "days": [...] }`. `description` and `color` are optional; `color` must be a 6-digit hex value.

**Success — `201 Created`**

```json
{
  "data": {
    "habit": {
      "id": "13",
      "name": "Learn Mandarin",
      "type": "build",
      "schedule": { "kind": "weekdays", "days": [1, 3, 5] },
      "description": "Practice for 15 minutes",
      "color": "#8b5cf6",
      "archivedAt": null,
      "createdAt": "2026-11-24T21:25:14.000Z"
    }
  }
}
```

**Errors**

`400 Bad Request` — validation failure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid habit payload",
    "fieldErrors": {
      "name": "Habit name is required",
      "color": "Use a 6-digit hex color, e.g. #06b6d4"
    }
  }
}
```

`401 Unauthorized` — missing, invalid, or expired token:

```json
{
  "error": { "code": "UNAUTHORIZED", "message": "Sign in required" }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -X POST http://localhost:3000/api/habits \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Learn Mandarin","type":"build","schedule":{"kind":"weekdays","days":[1,3,5]},"color":"#8b5cf6"}'
```

### `PATCH /api/habits/:id`

Update editable fields of one of the signed-in user's active habits. `type` is immutable, and at least one field must be supplied. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Path parameters**

| Name | Required | Format |
| --- | --- | --- |
| `id` | yes | numeric habit id |

**Sample payload**

```json
{
  "name": "Morning meditation (20 min)",
  "description": "Twenty quiet minutes",
  "color": "#22d3ee",
  "schedule": { "kind": "weekdays", "days": [1, 3, 5] }
}
```

All fields are optional, but the body cannot be empty. `schedule` accepts the same shapes as `POST /api/habits`. Omitted fields are left unchanged; explicitly passing `null` for `description` or `color` clears it.

**Success — `200 OK`**

```json
{
  "data": {
    "habit": {
      "id": "13",
      "name": "Morning meditation (20 min)",
      "type": "build",
      "schedule": { "kind": "weekdays", "days": [1, 3, 5] },
      "description": "Twenty quiet minutes",
      "color": "#22d3ee",
      "archivedAt": null,
      "createdAt": "2026-11-24T21:25:14.000Z"
    }
  }
}
```

**Errors**

`400 Bad Request` — invalid id or payload:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid habit payload",
    "fieldErrors": { "form": "Provide at least one field to update" }
  }
}
```

`401 Unauthorized` — missing, invalid, or expired token. `404 Not Found` — the habit does not exist, belongs to another user, or is already archived:

```json
{
  "error": { "code": "NOT_FOUND", "message": "Habit not found" }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -X PATCH http://localhost:3000/api/habits/13 \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Morning meditation (20 min)","color":"#22d3ee"}'
```

### `DELETE /api/habits/:id`

Archive a habit. This is a soft delete: logs and goals keep their link, and the habit disappears from `GET /api/habits`. No hard delete is exposed. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Path parameters**

| Name | Required | Format |
| --- | --- | --- |
| `id` | yes | numeric habit id |

**Query parameters:** none. **Payload:** none.

**Success — `200 OK`**

```json
{
  "data": {
    "habit": {
      "id": "13",
      "archivedAt": "2026-11-24T21:31:27.000Z"
    }
  }
}
```

**Errors**

`400 Bad Request` — invalid id. `401 Unauthorized` — missing, invalid, or expired token. `404 Not Found` — the habit does not exist, belongs to another user, or is already archived:

```json
{
  "error": { "code": "NOT_FOUND", "message": "Habit not found" }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -X DELETE http://localhost:3000/api/habits/13 \
  -H "Authorization: Bearer $TOKEN"
```

### `POST /api/goals`

Create a goal linked to one of the signed-in user's active habits. Progress and status are derived immediately from that habit's effective logs, so the response uses the same shape as `GET /api/goals`. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Query parameters:** none.

**Sample payload**

```json
{
  "habitId": "9",
  "metric": "streak_days",
  "targetValue": 20,
  "period": "overall",
  "startDate": "2026-11-01",
  "endDate": null
}
```

**Payload fields**

| Name | Required | Values | Description |
| --- | --- | --- | --- |
| `habitId` | yes | numeric id (string or number) | Habit to track; must be active and owned by the user. |
| `metric` | yes | `streak_days`, `weekly_rate`, `total_days`, `max_relapses` | What the goal measures. |
| `targetValue` | yes | positive integer | Target for `metric`; max `100` for `weekly_rate`. |
| `period` | yes | `weekly`, `monthly`, `overall` | Reporting period. |
| `startDate` | yes | `YYYY-MM-DD` | First tracked day. |
| `endDate` | no | `YYYY-MM-DD` or `null` | Last tracked day; defaults to `null`. Cannot be before `startDate`. |

`name` is generated from `metric` and `targetValue`; it is not accepted in the payload.

**Success — `201 Created`**

```json
{
  "data": {
    "goal": {
      "id": "13",
      "habitId": "9",
      "habitName": "Morning meditation",
      "name": "20-day streak",
      "metric": "streak_days",
      "targetValue": 20,
      "period": "overall",
      "startDate": "2026-11-01",
      "endDate": null,
      "progress": 12,
      "status": "active"
    }
  }
}
```

**Errors**

`400 Bad Request` — validation failure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid goal payload",
    "fieldErrors": { "targetValue": "Weekly rate target cannot exceed 100" }
  }
}
```

`401 Unauthorized` — missing, invalid, or expired token. `404 Not Found` — the habit does not exist, belongs to another user, or is archived:

```json
{
  "error": { "code": "NOT_FOUND", "message": "Habit not found" }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -X POST http://localhost:3000/api/goals \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"habitId":"9","metric":"streak_days","targetValue":20,"period":"overall","startDate":"2026-11-01"}'
```

### `PATCH /api/goals/:id`

Update editable fields of one of the signed-in user's goals. The partial patch is merged onto the stored goal and re-validated, so cross-field rules (for example `weekly_rate` targets cannot exceed `100`) still apply. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Path parameters**

| Name | Required | Format |
| --- | --- | --- |
| `id` | yes | numeric goal id |

**Sample payload**

```json
{ "targetValue": 30, "endDate": "2026-12-31" }
```

All fields are optional, but the body cannot be empty. Accepted fields are `habitId`, `metric`, `targetValue`, `period`, `startDate`, and `endDate`. Passing `null` for `endDate` clears it. If `habitId` changes, the new habit must be active and owned by the user.

**Success — `200 OK`**

```json
{
  "data": {
    "goal": {
      "id": "13",
      "habitId": "9",
      "habitName": "Morning meditation",
      "name": "30 days logged",
      "metric": "total_days",
      "targetValue": 30,
      "period": "overall",
      "startDate": "2026-11-01",
      "endDate": "2026-12-31",
      "progress": 12,
      "status": "active"
    }
  }
}
```

**Errors**

`400 Bad Request` — invalid id, invalid patch, or a cross-field rule broken by the merged values:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid goal payload",
    "fieldErrors": { "targetValue": "Weekly rate target cannot exceed 100" }
  }
}
```

`401 Unauthorized` — missing, invalid, or expired token. `404 Not Found` — the goal or the replacement habit does not exist, belongs to another user, or is archived:

```json
{
  "error": { "code": "NOT_FOUND", "message": "Goal not found" }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -X PATCH http://localhost:3000/api/goals/13 \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"targetValue":30,"endDate":"2026-12-31"}'
```

### `DELETE /api/goals/:id`

Delete a goal. Unlike habits, goals have no archive column, so this is a hard delete; logs and habits are untouched. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Path parameters**

| Name | Required | Format |
| --- | --- | --- |
| `id` | yes | numeric goal id |

**Query parameters:** none. **Payload:** none.

**Success — `200 OK`**

```json
{ "data": { "goal": { "id": "13", "deleted": true } } }
```

**Errors**

`400 Bad Request` — invalid id. `401 Unauthorized` — missing, invalid, or expired token. `404 Not Found` — the goal does not exist or belongs to another user:

```json
{
  "error": { "code": "NOT_FOUND", "message": "Goal not found" }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -X DELETE http://localhost:3000/api/goals/13 \
  -H "Authorization: Bearer $TOKEN"
```

### `GET /api/habits/:id`

Read one active habit. Useful for pre-filling an edit form. Protected endpoint. The response shape matches the `habits[]` entries from `GET /api/habits`, including `done` for today.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Path parameters**

| Name | Required | Format |
| --- | --- | --- |
| `id` | yes | numeric habit id |

**Query parameters:** none.

**Success — `200 OK`**

```json
{
  "data": {
    "habit": {
      "id": "9",
      "name": "Morning meditation",
      "type": "build",
      "schedule": { "kind": "daily" },
      "description": "Ten quiet minutes before checking the phone.",
      "color": "#06b6d4",
      "archivedAt": null,
      "createdAt": "2026-11-24T20:28:53.000Z",
      "done": false
    }
  }
}
```

Archived habits are not returned and are treated as `404`. `done` uses today in the signed-in user's timezone, as described under `GET /api/habits`.

**Errors**

`400 Bad Request` — invalid id:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid habit id",
    "fieldErrors": { "id": "Use a numeric habit id" }
  }
}
```

`401 Unauthorized` — missing, invalid, or expired token. `404 Not Found` — the habit does not exist, belongs to another user, or is archived:

```json
{
  "error": { "code": "NOT_FOUND", "message": "Habit not found" }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/habits/9
```

### `POST /api/auth/register`

Create an account. Public endpoint. There is no email verification step — the account is usable immediately with `POST /api/auth/login`.

**Query parameters:** none.

**Sample payload**

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "confirmPassword": "password123"
}
```

`name` is accepted so the existing sign-up form can post unchanged, but the `users` table has no name column, so it is not stored or returned. Email is stored lowercased. Password must be at least 8 characters and match `confirmPassword`.

**Success — `201 Created`**

```json
{
  "data": {
    "user": { "id": "2", "email": "jane@example.com", "timezone": "UTC" }
  }
}
```

Registration does not issue a session. Call `POST /api/auth/login` afterwards to get a token/cookie.

**Errors**

`400 Bad Request` — validation failure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid register payload",
    "fieldErrors": { "password": "Use at least 8 characters" }
  }
}
```

`409 Conflict` — email already registered (case-insensitive):

```json
{
  "error": { "code": "CONFLICT", "message": "Email is already registered" }
}
```

**Sample curl**

```bash
curl -i -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"password123","confirmPassword":"password123"}'
```

### `POST /api/auth/logout`

End the current session. Requires authentication; accepts a Bearer token or the session cookie. The raw token is hashed with SHA-256 before the session row is deleted, and the cookie is expired in the response.

**Query parameters:** none. **Payload:** none.

**Success — `200 OK`**

```json
{ "data": { "ok": true } }
```

The response also includes `Set-Cookie: habit_shaper_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`, with `Secure` added for HTTPS requests or when `COOKIE_SECURE=true`.

**Errors**

`401 Unauthorized` — missing, invalid, or expired token:

```json
{
  "error": { "code": "UNAUTHORIZED", "message": "Sign in required" }
}
```

**Sample curl**

```bash
TOKEN='paste data.session.token from login'

curl -i -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

## Implemented log endpoints

Use `curl -b cookies.txt` or `-H "Authorization: Bearer $TOKEN"` for all of these once logged in.

### `POST /api/habits/:id/check-ins`

Record a build-habit completion. Protected endpoint. The completion is an append-only `add` log entry; a later `DELETE` writes a `remove` entry instead of deleting the row.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Path parameters**

| Name | Required | Format |
| --- | --- | --- |
| `id` | yes | numeric habit id |

**Payload**

| Name | Required | Format | Description |
| --- | --- | --- | --- |
| `date` | no | `YYYY-MM-DD` | Calendar date to complete; defaults to today in the signed-in user's timezone. Past dates are allowed; future dates are rejected. |

**Sample payload**

```json
{ "date": "2026-11-25" }
```

**Success — `201 Created`**

```json
{
  "data": {
    "log": {
      "id": "31",
      "habitId": "1",
      "date": "2026-11-25",
      "kind": "completion",
      "action": "add",
      "active": true
    }
  }
}
```

**Errors:** `400 VALIDATION_ERROR` (invalid/future date), `401 UNAUTHORIZED`, `404 NOT_FOUND`, `409 CONFLICT` if the habit is a `break` habit or the date is already active.

```json
{
  "error": { "code": "CONFLICT", "message": "Completion already recorded for this date" }
}
```

**Sample curl**

```bash
curl -i -b cookies.txt -X POST http://localhost:3000/api/habits/1/check-ins \
  -H 'Content-Type: application/json' \
  -d '{"date":"2026-11-25"}'
```

### `DELETE /api/habits/:id/check-ins`

Undo a completion by inserting an append-only `remove` log entry. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Path parameters**

| Name | Required | Format |
| --- | --- | --- |
| `id` | yes | numeric habit id |

**Payload**

| Name | Required | Format | Description |
| --- | --- | --- | --- |
| `date` | no | `YYYY-MM-DD` | Date whose completion should be undone; defaults to today in the signed-in user's timezone. |

**Sample payload**

```json
{ "date": "2026-11-25" }
```

**Success — `200 OK`**

```json
{
  "data": { "habitId": "1", "date": "2026-11-25", "completed": false }
}
```

**Errors:** `400 VALIDATION_ERROR` (invalid/future date), `401 UNAUTHORIZED`, `404 NOT_FOUND`, `409 CONFLICT` if the habit is a `break` habit or there is no active completion to undo.

**Sample curl**

```bash
curl -i -b cookies.txt -X DELETE http://localhost:3000/api/habits/1/check-ins \
  -H 'Content-Type: application/json' \
  -d '{"date":"2026-11-25"}'
```

### `POST /api/habits/:id/relapses`

Record a break-habit relapse. This resets the clean streak from that date. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Path parameters**

| Name | Required | Format |
| --- | --- | --- |
| `id` | yes | numeric habit id |

**Payload**

| Name | Required | Format | Description |
| --- | --- | --- | --- |
| `date` | no | `YYYY-MM-DD` | Calendar date of the relapse; defaults to today in the signed-in user's timezone. Past dates are allowed; future dates are rejected. |
| `note` | no | string, max 500 | Optional explanation stored with the log entry. |

**Sample payload**

```json
{
  "date": "2026-11-25",
  "note": "Doomscrolled in bed"
}
```

**Success — `201 Created`**

```json
{
  "data": {
    "log": {
      "id": "32",
      "habitId": "4",
      "date": "2026-11-25",
      "kind": "relapse",
      "action": "add",
      "active": true,
      "note": "Doomscrolled in bed"
    }
  }
}
```

**Errors:** `400 VALIDATION_ERROR` (invalid/future date or note over 500 characters), `401 UNAUTHORIZED`, `404 NOT_FOUND`, `409 CONFLICT` if the habit is not a `break` habit or the date already has an active relapse.

```json
{
  "error": { "code": "CONFLICT", "message": "Relapse already recorded for this date" }
}
```

**Sample curl**

```bash
curl -i -b cookies.txt -X POST http://localhost:3000/api/habits/4/relapses \
  -H 'Content-Type: application/json' \
  -d '{"date":"2026-11-25","note":"Doomscrolled in bed"}'
```

### `DELETE /api/habits/:id/relapses`

Undo a relapse by inserting an append-only `remove` log entry, restoring the clean state for that date. Protected endpoint.

**Headers**

| Name | Required | Value |
| --- | --- | --- |
| `Authorization` | yes* | `Bearer <token>` from `POST /api/auth/login` |

\* The `habit_shaper_session` cookie is accepted as an alternative.

**Path parameters**

| Name | Required | Format |
| --- | --- | --- |
| `id` | yes | numeric habit id |

**Payload**

| Name | Required | Format | Description |
| --- | --- | --- | --- |
| `date` | no | `YYYY-MM-DD` | Date whose relapse should be undone; defaults to today in the signed-in user's timezone. |

**Sample payload**

```json
{ "date": "2026-11-25" }
```

**Success — `200 OK`**

```json
{
  "data": { "habitId": "4", "date": "2026-11-25", "relapsed": false }
}
```

**Errors:** `400 VALIDATION_ERROR` (invalid/future date), `401 UNAUTHORIZED`, `404 NOT_FOUND`, `409 CONFLICT` if the habit is not a `break` habit or there is no active relapse to undo.

**Sample curl**

```bash
curl -i -b cookies.txt -X DELETE http://localhost:3000/api/habits/4/relapses \
  -H 'Content-Type: application/json' \
  -d '{"date":"2026-11-25"}'
```

## Planned endpoints

### `GET /api/habits/:id/summary`

Return derived streak and weekly statistics. Values are computed from effective log state, never stored counters.

**Query parameters**

| Name | Required | Format | Description |
| --- | --- | --- | --- |
| `from` | no | `YYYY-MM-DD` | Inclusive start date; defaults to the start of the current ISO week. |
| `to` | no | `YYYY-MM-DD` | Inclusive end date; defaults to today in the user's timezone. |

**Success — `200 OK`**

```json
{
  "data": {
    "habitId": "1",
    "type": "build",
    "period": { "from": "2026-11-23", "to": "2026-11-29" },
    "currentStreak": 12,
    "weeklyRate": 86,
    "scheduledDays": 7,
    "activeDays": 6,
    "daysMissed": 1,
    "days": [
      { "date": "2026-11-23", "scheduled": true, "active": true },
      { "date": "2026-11-24", "scheduled": true, "active": false }
    ]
  }
}
```

For a `break` habit, `active` means "clean" and a relapse sets it to `false`.

**Errors:** `400 VALIDATION_ERROR` (bad/inverted date range), `401 UNAUTHORIZED`, `404 NOT_FOUND`.

**Sample curl**

```bash
curl -i -b cookies.txt 'http://localhost:3000/api/habits/1/summary?from=2026-11-23&to=2026-11-29'
```





