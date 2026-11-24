import { prisma } from '../lib/prisma'
import type { DashboardHabitRecord } from '../models/dashboard.model'

/** Active habits and only the log window needed for streaks and the current week. */
export async function findDashboardHabits(
  userId: bigint,
  from: Date,
  to: Date,
): Promise<DashboardHabitRecord[]> {
  const habits = await prisma.habit.findMany({
    where: { userId, archivedAt: null },
    select: {
      id: true,
      type: true,
      schedule: true,
      logs: {
        where: { date: { gte: from, lte: to } },
        select: {
          id: true,
          date: true,
          kind: true,
          action: true,
          createdAt: true,
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      },
    },
  })

  return habits.map((habit) => ({
    id: habit.id,
    type: habit.type,
    schedule: habit.schedule,
    logs: habit.logs,
  }))
}
