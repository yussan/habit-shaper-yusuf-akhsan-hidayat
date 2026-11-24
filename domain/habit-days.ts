import {
  DASHBOARD_LOG_LOOKBACK_DAYS,
  type DashboardHabitRecord,
  type DashboardLogKind,
  type DashboardLogRecord,
  type ScheduleRule,
} from '../models/dashboard.model'
import { addDays, isoWeekday, startOfIsoWeek, toDateKey } from './dates'

export type PreparedHabit = {
  habit: DashboardHabitRecord
  rule: ScheduleRule
  activeKeys: Set<string>
}

export function parseSchedule(value: unknown): ScheduleRule {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const raw = value as Record<string, unknown>

    if (raw.kind === 'daily') return { kind: 'daily' }

    if (raw.kind === 'weekdays' && Array.isArray(raw.days)) {
      return {
        kind: 'weekdays',
        days: raw.days.filter(
          (day): day is number =>
            typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 7,
        ),
      }
    }
  }

  return { kind: 'daily' }
}

export function effectiveActiveKeys(habit: DashboardHabitRecord): Set<string> {
  const latest = new Map<string, DashboardLogRecord>()

  for (const log of habit.logs) {
    const key = `${toDateKey(log.date)}:${log.kind}`
    const current = latest.get(key)
    const isNewer =
      !current ||
      log.createdAt.getTime() > current.createdAt.getTime() ||
      (log.createdAt.getTime() === current.createdAt.getTime() && log.id > current.id)

    if (isNewer) latest.set(key, log)
  }

  return new Set(
    [...latest.entries()].filter(([, log]) => log.action === 'add').map(([key]) => key),
  )
}

export function prepareHabits(habits: DashboardHabitRecord[]): PreparedHabit[] {
  return habits.map((habit) => ({
    habit,
    rule: parseSchedule(habit.schedule),
    activeKeys: effectiveActiveKeys(habit),
  }))
}

export function isScheduled(rule: ScheduleRule, date: Date): boolean {
  if (rule.kind === 'daily') return true
  return rule.days.includes(isoWeekday(date))
}

export function isDaySuccessful(
  habit: DashboardHabitRecord,
  activeKeys: Set<string>,
  date: Date,
): boolean {
  const kind = habit.type === 'build' ? 'completion' : 'relapse'
  const hasActiveEvent = activeKeys.has(`${toDateKey(date)}:${kind}`)

  return habit.type === 'build' ? hasActiveEvent : !hasActiveEvent
}

export function currentStreak(
  prepared: PreparedHabit,
  today: Date,
  lookbackDays = DASHBOARD_LOG_LOOKBACK_DAYS,
): number {
  const { habit, rule, activeKeys } = prepared
  const lookbackStart = addDays(today, -lookbackDays)
  let cursor = today

  // Build habits may still be pending today; a relapse today ends a clean streak.
  if (isScheduled(rule, cursor) && !isDaySuccessful(habit, activeKeys, cursor)) {
    cursor = addDays(cursor, -1)
  }

  let streak = 0

  while (cursor.getTime() >= lookbackStart.getTime()) {
    if (isScheduled(rule, cursor)) {
      if (!isDaySuccessful(habit, activeKeys, cursor)) break
      streak += 1
    }

    cursor = addDays(cursor, -1)
  }

  return streak
}

export function weeklyRateForHabit(prepared: PreparedHabit, today: Date): number {
  const weekStart = startOfIsoWeek(today)
  let scheduled = 0
  let active = 0

  for (let index = 0; index < 7; index += 1) {
    const date = addDays(weekStart, index)
    if (date.getTime() > today.getTime()) break
    if (!isScheduled(prepared.rule, date)) continue

    scheduled += 1
    if (isDaySuccessful(prepared.habit, prepared.activeKeys, date)) active += 1
  }

  return scheduled === 0 ? 0 : Math.round((active / scheduled) * 100)
}

function eachDate(from: Date, to: Date, visit: (date: Date) => void): void {
  if (to.getTime() < from.getTime()) return

  let cursor = from
  while (cursor.getTime() <= to.getTime()) {
    visit(cursor)
    cursor = addDays(cursor, 1)
  }
}

export function countSuccessfulDays(prepared: PreparedHabit, from: Date, to: Date): number {
  let count = 0

  eachDate(from, to, (date) => {
    if (
      isScheduled(prepared.rule, date) &&
      isDaySuccessful(prepared.habit, prepared.activeKeys, date)
    ) {
      count += 1
    }
  })

  return count
}

export function countActiveEventDays(
  prepared: PreparedHabit,
  from: Date,
  to: Date,
  kind: DashboardLogKind,
): number {
  let count = 0

  eachDate(from, to, (date) => {
    if (
      isScheduled(prepared.rule, date) &&
      prepared.activeKeys.has(`${toDateKey(date)}:${kind}`)
    ) {
      count += 1
    }
  })

  return count
}
