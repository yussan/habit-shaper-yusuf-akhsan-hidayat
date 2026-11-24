import {
  DASHBOARD_LOG_LOOKBACK_DAYS,
  type DashboardData,
  type DashboardHabitRecord,
  type DashboardLogRecord,
  type DashboardWeekDay,
  type DashboardWeekDayState,
  type ScheduleRule,
} from '../models/dashboard.model'
import { addDays, isoWeekday, startOfIsoWeek, toDateKey } from './dates'

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function parseSchedule(value: unknown): ScheduleRule {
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

function effectiveActiveKeys(habit: DashboardHabitRecord): Set<string> {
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

function isScheduled(rule: ScheduleRule, date: Date): boolean {
  if (rule.kind === 'daily') return true
  return rule.days.includes(isoWeekday(date))
}

function isDaySuccessful(
  habit: DashboardHabitRecord,
  activeKeys: Set<string>,
  date: Date,
): boolean {
  const kind = habit.type === 'build' ? 'completion' : 'relapse'
  const hasActiveEvent = activeKeys.has(`${toDateKey(date)}:${kind}`)

  return habit.type === 'build' ? hasActiveEvent : !hasActiveEvent
}

function currentStreak(
  habit: DashboardHabitRecord,
  rule: ScheduleRule,
  activeKeys: Set<string>,
  today: Date,
): number {
  const lookbackStart = addDays(today, -DASHBOARD_LOG_LOOKBACK_DAYS)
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

export function buildDashboardData(
  habits: DashboardHabitRecord[],
  today: Date,
  timezone: string,
): DashboardData {
  const prepared = habits.map((habit) => ({
    habit,
    rule: parseSchedule(habit.schedule),
    activeKeys: effectiveActiveKeys(habit),
  }))

  const weekStart = startOfIsoWeek(today)
  const weekEnd = addDays(weekStart, 6)

  let scheduledTotal = 0
  let activeTotal = 0

  const days: DashboardWeekDay[] = []

  for (let index = 0; index < 7; index += 1) {
    const date = addDays(weekStart, index)
    const future = date.getTime() > today.getTime()
    const scheduledHabits = prepared.filter(({ rule }) => isScheduled(rule, date))
    const activeCount = future
      ? 0
      : scheduledHabits.filter(({ habit, activeKeys }) => isDaySuccessful(habit, activeKeys, date))
          .length
    const scheduledCount = scheduledHabits.length

    if (!future) {
      scheduledTotal += scheduledCount
      activeTotal += activeCount
    }

    let state: DashboardWeekDayState
    if (future) state = 'future'
    else if (scheduledCount === 0) state = 'idle'
    else if (activeCount === scheduledCount) state = 'done'
    else if (activeCount > 0) state = 'partial'
    else state = 'missed'

    days.push({
      date: toDateKey(date),
      label: WEEKDAY_LABELS[isoWeekday(date) - 1],
      state,
      scheduled: scheduledCount,
      active: activeCount,
      rate: scheduledCount === 0 ? 0 : Math.round((activeCount / scheduledCount) * 100),
    })
  }

  const buildStreak = Math.max(
    0,
    ...prepared
      .filter(({ habit }) => habit.type === 'build')
      .map(({ habit, rule, activeKeys }) => currentStreak(habit, rule, activeKeys, today)),
  )

  const cleanStreak = Math.max(
    0,
    ...prepared
      .filter(({ habit }) => habit.type === 'break')
      .map(({ habit, rule, activeKeys }) => currentStreak(habit, rule, activeKeys, today)),
  )

  return {
    date: toDateKey(today),
    timezone,
    summary: {
      buildStreak,
      cleanStreak,
      weeklyRate: scheduledTotal === 0 ? 0 : Math.round((activeTotal / scheduledTotal) * 100),
      scheduledDays: scheduledTotal,
      activeDays: activeTotal,
      missedDays: scheduledTotal - activeTotal,
    },
    week: {
      from: toDateKey(weekStart),
      to: toDateKey(weekEnd),
      completedDays: days.filter((day) => day.state === 'done').length,
      partialDays: days.filter((day) => day.state === 'partial').length,
      missedDays: days.filter((day) => day.state === 'missed').length,
      futureDays: days.filter((day) => day.state === 'future').length,
      idleDays: days.filter((day) => day.state === 'idle').length,
      days,
    },
  }
}
