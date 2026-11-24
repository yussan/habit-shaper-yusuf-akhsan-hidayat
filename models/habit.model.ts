import type { Habit } from '../generated/prisma/client'

/** Database shape for a habit row. */
export type HabitRecord = Habit

/** Safe habit shape returned by API responses (BigInt ids and dates stringified). */
export type PublicHabit = {
  id: string
  name: string
  type: Habit['type']
  schedule: Habit['schedule']
  description: string | null
  color: string | null
  archivedAt: string | null
  createdAt: string
}

export function toPublicHabit(habit: HabitRecord): PublicHabit {
  return {
    id: habit.id.toString(),
    name: habit.name,
    type: habit.type,
    schedule: habit.schedule,
    description: habit.description,
    color: habit.color,
    archivedAt: habit.archivedAt?.toISOString() ?? null,
    createdAt: habit.createdAt.toISOString(),
  }
}
