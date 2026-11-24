import type { HabitSchedule } from '../lib/api'

export type HabitType = 'build' | 'break'

export const typeLabels: Record<HabitType, string> = {
  build: 'Build',
  break: 'Break',
}

export const weekdayOptions = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 7, label: 'Sun' },
] as const

export function scheduleToValue(schedule: HabitSchedule): 'daily' | 'weekdays' | 'custom' {
  if (schedule.kind === 'daily') return 'daily'

  const isMonToFri = schedule.days.length === 5 && [1, 2, 3, 4, 5].every((day) => schedule.days.includes(day))
  return isMonToFri ? 'weekdays' : 'custom'
}

export function scheduleLabel(schedule: HabitSchedule): string {
  if (schedule.kind === 'daily') return 'Daily'

  const value = scheduleToValue(schedule)
  if (value === 'weekdays') return 'Weekdays'

  return schedule.days
    .map((day) => weekdayOptions.find((option) => option.value === day)?.label ?? String(day))
    .join(', ')
}
