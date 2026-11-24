import { initialHabits } from './habits'

export type GoalStatus = 'active' | 'achieved' | 'missed'

export type Goal = {
  id: string
  name: string
  habitId: string
  targetDays: number
  progress: number
  status: GoalStatus
}

export const statusLabels: Record<GoalStatus, string> = {
  active: 'Active',
  achieved: 'Achieved',
  missed: 'Missed',
}

export const initialGoals: Goal[] = [
  {
    id: 'meditate-20-days',
    name: 'Meditate 20 days',
    habitId: 'morning-meditation',
    targetDays: 20,
    progress: 12,
    status: 'active',
  },
  {
    id: 'read-100-pages',
    name: 'Read 100 pages',
    habitId: 'read-20-pages',
    targetDays: 30,
    progress: 18,
    status: 'active',
  },
  {
    id: '30-clean-days',
    name: '30 clean days',
    habitId: 'no-doomscrolling',
    targetDays: 30,
    progress: 30,
    status: 'achieved',
  },
]

export function getHabitName(habitId: string): string {
  return initialHabits.find((habit) => habit.id === habitId)?.name ?? 'Unknown habit'
}
