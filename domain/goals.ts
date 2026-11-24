import type { GoalRecord, PublicGoal, GoalStatus } from '../models/goal.model'
import { toDateKey } from './dates'
import {
  countActiveEventDays,
  countSuccessfulDays,
  currentStreak,
  weeklyRateForHabit,
  type PreparedHabit,
} from './habit-days'

function periodEnd(goal: GoalRecord, today: Date): Date {
  if (!goal.endDate) return today
  return goal.endDate.getTime() < today.getTime() ? goal.endDate : today
}

function progressFor(goal: GoalRecord, prepared: PreparedHabit | undefined, today: Date): number {
  if (!prepared) return 0

  switch (goal.metric) {
    case 'streak_days':
      return currentStreak(prepared, today)
    case 'weekly_rate':
      return weeklyRateForHabit(prepared, today)
    case 'total_days':
      return countSuccessfulDays(prepared, goal.startDate, periodEnd(goal, today))
    case 'max_relapses':
      return countActiveEventDays(prepared, goal.startDate, periodEnd(goal, today), 'relapse')
  }
}

function statusFor(goal: GoalRecord, progress: number, today: Date): GoalStatus {
  const met = goal.metric === 'max_relapses' ? progress <= goal.targetValue : progress >= goal.targetValue

  if (met) return 'achieved'
  if (goal.endDate && goal.endDate.getTime() < today.getTime()) return 'missed'
  return 'active'
}

function nameFor(goal: GoalRecord): string {
  switch (goal.metric) {
    case 'streak_days':
      return goal.habit.type === 'break'
        ? `${goal.targetValue} clean days`
        : `${goal.targetValue}-day streak`
    case 'weekly_rate':
      return `${goal.targetValue}% weekly completion`
    case 'total_days':
      return `${goal.targetValue} days logged`
    case 'max_relapses':
      return `Max ${goal.targetValue} relapses`
  }
}

export function buildPublicGoals(
  goals: GoalRecord[],
  preparedByHabitId: Map<bigint, PreparedHabit>,
  today: Date,
): PublicGoal[] {
  return goals.map((goal) => {
    const progress = progressFor(goal, preparedByHabitId.get(goal.habitId), today)

    return {
      id: goal.id.toString(),
      habitId: goal.habitId.toString(),
      habitName: goal.habit.name,
      name: nameFor(goal),
      metric: goal.metric,
      targetValue: goal.targetValue,
      period: goal.period,
      startDate: toDateKey(goal.startDate),
      endDate: goal.endDate ? toDateKey(goal.endDate) : null,
      progress,
      status: statusFor(goal, progress, today),
    }
  })
}
