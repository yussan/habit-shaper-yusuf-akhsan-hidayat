import type { DashboardLogRecord } from './dashboard.model'

export type GoalMetric = 'streak_days' | 'weekly_rate' | 'total_days' | 'max_relapses'
export type GoalPeriod = 'weekly' | 'monthly' | 'overall'
export type GoalStatus = 'active' | 'achieved' | 'missed'

export type GoalHabitRecord = {
  id: bigint
  name: string
  type: 'build' | 'break'
  schedule: unknown
  archivedAt: Date | null
}

export type GoalRecord = {
  id: bigint
  habitId: bigint
  metric: GoalMetric
  targetValue: number
  period: GoalPeriod
  startDate: Date
  endDate: Date | null
  createdAt: Date
  habit: GoalHabitRecord
}

export type GoalLogRecord = DashboardLogRecord & { habitId: bigint }

export type PublicGoal = {
  id: string
  habitId: string
  habitName: string
  name: string
  metric: GoalMetric
  targetValue: number
  period: GoalPeriod
  startDate: string
  endDate: string | null
  progress: number
  status: GoalStatus
}
