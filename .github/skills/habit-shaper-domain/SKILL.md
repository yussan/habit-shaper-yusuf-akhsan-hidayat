---
name: habit-shaper-domain
description: 'Implement or verify Habit Shaper streak, weekly-rate, relapse-reset, and goal-progress logic. Use for build habits, break habits, check-ins, clean days, relapses, streaks, missed days per week, goal status, timezone edge cases, and domain unit tests.'
---

# Habit Shaper Domain Logic

## When to use

Any work on streak calculation, weekly completion rate, clean-day counts, relapse resets, goal progress, or the append-only habit log.

## References

- [Architecture §8 streak rules and §11 edge cases](../../../docs/architecture.md)
- [Data model §4 derived values and §5 invariants](../../../docs/data-model.md)

## Rules to implement exactly

**Build habits**

- `completed(date)` = active `completion` event on a scheduled date.
- Current streak counts consecutive scheduled completed dates backward from today. If today is not complete, start from the last completed scheduled date no earlier than yesterday.
- Weekly completion rate is `completed scheduled days / scheduled days` in an ISO week (Monday–Sunday). Missed days = `scheduled − completed`. The current week uses elapsed scheduled days only.

**Break habits**

- `clean(date)` = scheduled date with no active `relapse` event.
- Current clean streak counts consecutive scheduled clean dates ending today (or yesterday if today has no relapse yet). A relapse on date `D` resets the active streak; counting resumes on the next scheduled date after `D`.
- Display clean days as `Day 1`, `Day 2`, … derived from the count. Never delete relapse history.

**Log and goals**

- `habit_logs` is append-only. An `action = 'remove'` row supersedes the latest active event for the same `(habit_id, date, kind)`. Effective state is the row with greatest `created_at`, tie-broken by `id`.
- Only scheduled dates (`daily` or configured weekdays) count; unscheduled days neither help nor break a streak.
- "Today" comes from the user's IANA timezone, resolved server-side. Reject future dates.
- Goals use `streak_days`, `weekly_rate`, `total_days`, or `max_relapses` over `weekly`, `monthly`, or `overall` periods; status is `active`, `achieved`, `missed`, or `archived`.

## Procedure

1. Implement these rules as pure functions in `domain/` with no Fastify, MySQL, or React imports.
2. Model scheduled dates explicitly; do not assume every habit is daily.
3. Return derived values to callers; never persist a streak counter.
4. Write table-driven unit tests covering: missed days, unscheduled days, relapse reset and recovery, undo corrections, DST/timezone changes, partial weeks, future dates, and goals at/around target.
5. Run the unit tests before wiring the functions into API routes. Commit with `feat: add pure streak and summary engine with tests`.

## Anti-patterns

- Counting calendar days instead of scheduled days
- Trusting a browser-supplied "today"
- Mutating or deleting log rows to undo a check-in
- Recomputing streaks inside React components
