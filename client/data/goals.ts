import type { GoalMetric, GoalPeriod, GoalStatus } from '../lib/api'

export type { GoalMetric, GoalPeriod, GoalStatus }

export const statusLabels: Record<GoalStatus, string> = {
  active: 'Active',
  achieved: 'Achieved',
  missed: 'Missed',
}

export const metricLabels: Record<GoalMetric, string> = {
  streak_days: 'Streak days',
  weekly_rate: 'Weekly rate',
  total_days: 'Total days',
  max_relapses: 'Max relapses',
}

export const periodLabels: Record<GoalPeriod, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  overall: 'Overall',
}
