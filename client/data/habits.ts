export type HabitType = 'build' | 'break'

export type Habit = {
  id: string
  name: string
  type: HabitType
  schedule: string
  streak: string
  done: boolean
}

export const typeLabels: Record<HabitType, string> = {
  build: 'Build',
  break: 'Break',
}

export const scheduleLabels: Record<string, string> = {
  daily: 'Daily',
  weekdays: 'Weekdays',
  custom: 'Custom days',
}

export const initialHabits: Habit[] = [
  {
    id: 'morning-meditation',
    name: 'Morning meditation',
    type: 'build',
    schedule: 'Daily',
    streak: '12 day streak',
    done: true,
  },
  {
    id: 'read-20-pages',
    name: 'Read 20 pages',
    type: 'build',
    schedule: 'Daily',
    streak: '6 day streak',
    done: false,
  },
  {
    id: 'exercise',
    name: 'Exercise',
    type: 'build',
    schedule: 'Mon, Wed, Fri',
    streak: '3 day streak',
    done: false,
  },
  {
    id: 'no-doomscrolling',
    name: 'No doomscrolling',
    type: 'break',
    schedule: 'Daily',
    streak: '4 clean days',
    done: true,
  },
]

export function getHabitById(id: string | undefined): Habit | undefined {
  return initialHabits.find((habit) => habit.id === id)
}

export function getScheduleValue(schedule: string): string {
  if (schedule === scheduleLabels.daily) return 'daily'
  if (schedule === scheduleLabels.weekdays) return 'weekdays'
  return 'custom'
}
