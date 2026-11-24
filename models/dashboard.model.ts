/** Raw rows needed to derive the dashboard, plus the public API shape. */

export const DASHBOARD_LOG_LOOKBACK_DAYS = 366

export type DashboardHabitType = 'build' | 'break'
export type DashboardLogKind = 'completion' | 'relapse'
export type DashboardLogAction = 'add' | 'remove'

export type ScheduleRule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] }

export type DashboardLogRecord = {
  id: bigint
  date: Date
  kind: DashboardLogKind
  action: DashboardLogAction
  createdAt: Date
}

export type DashboardHabitRecord = {
  id: bigint
  type: DashboardHabitType
  schedule: unknown
  logs: DashboardLogRecord[]
}

export type DashboardWeekDayState = 'done' | 'partial' | 'missed' | 'future' | 'idle'

export type DashboardWeekDay = {
  date: string
  label: string
  state: DashboardWeekDayState
  scheduled: number
  active: number
  rate: number
}

export type DashboardData = {
  date: string
  timezone: string
  summary: {
    buildStreak: number
    cleanStreak: number
    weeklyRate: number
    scheduledDays: number
    activeDays: number
    missedDays: number
  }
  week: {
    from: string
    to: string
    completedDays: number
    partialDays: number
    missedDays: number
    futureDays: number
    idleDays: number
    days: DashboardWeekDay[]
  }
}
