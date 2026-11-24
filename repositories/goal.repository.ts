import { prisma } from '../lib/prisma'
import type { GoalLogRecord, GoalRecord } from '../models/goal.model'

export async function findGoals(userId: bigint, habitId?: bigint): Promise<GoalRecord[]> {
  const goals = await prisma.goal.findMany({
    where: {
      userId,
      ...(habitId ? { habitId } : {}),
    },
    select: {
      id: true,
      habitId: true,
      metric: true,
      targetValue: true,
      period: true,
      startDate: true,
      endDate: true,
      createdAt: true,
      habit: {
        select: {
          id: true,
          name: true,
          type: true,
          schedule: true,
          archivedAt: true,
        },
      },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })

  return goals
}

export async function findGoalHabitLogs(
  userId: bigint,
  habitIds: bigint[],
  from: Date,
  to: Date,
): Promise<GoalLogRecord[]> {
  if (habitIds.length === 0) return []

  return prisma.habitLog.findMany({
    where: {
      habitId: { in: habitIds },
      habit: { userId },
      date: { gte: from, lte: to },
    },
    select: {
      id: true,
      habitId: true,
      date: true,
      kind: true,
      action: true,
      createdAt: true,
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
}
