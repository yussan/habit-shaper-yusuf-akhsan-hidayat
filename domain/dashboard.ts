import type {
  DashboardData,
  DashboardHabitRecord,
  DashboardWeekDay,
  DashboardWeekDayState,
} from '../models/dashboard.model'
import { addDays, isoWeekday, startOfIsoWeek, toDateKey } from './dates'
import {
  currentStreak,
  isDaySuccessful,
  isScheduled,
  prepareHabits,
} from './habit-days'

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function buildDashboardData(
  habits: DashboardHabitRecord[],
  today: Date,
  timezone: string,
): DashboardData {
  const prepared = prepareHabits(habits)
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
      .map((entry) => currentStreak(entry, today)),
  )

  const cleanStreak = Math.max(
    0,
    ...prepared
      .filter(({ habit }) => habit.type === 'break')
      .map((entry) => currentStreak(entry, today)),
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
