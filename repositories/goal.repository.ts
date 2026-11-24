import { fromDateKey } from '../domain/dates'
import { prisma } from '../lib/prisma'
import type { CreateGoalInput } from '../client/schemas/goal'
import type { GoalLogRecord, GoalRecord } from '../models/goal.model'

const goalSelect = {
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
} as const

export async function findGoals(userId: bigint, habitId?: bigint): Promise<GoalRecord[]> {
  const goals = await prisma.goal.findMany({
    where: {
      userId,
      ...(habitId ? { habitId } : {}),
    },
    select: goalSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })

  return goals
}

export async function findOwnedActiveHabit(userId: bigint, habitId: bigint) {
  return prisma.habit.findFirst({
    where: { id: habitId, userId, archivedAt: null },
    select: { id: true },
  })
}

export function findOwnedGoal(userId: bigint, id: bigint) {
  return prisma.goal.findFirst({ where: { id, userId }, select: goalSelect })
}

export async function createGoal(
  userId: bigint,
  input: CreateGoalInput,
): Promise<GoalRecord> {
  return prisma.goal.create({
    data: {
      userId,
      habitId: BigInt(input.habitId),
      metric: input.metric,
      targetValue: input.targetValue,
      period: input.period,
      startDate: fromDateKey(input.startDate),
      endDate: input.endDate ? fromDateKey(input.endDate) : null,
    },
    select: goalSelect,
  })
}

export async function updateOwnedGoal(
  userId: bigint,
  id: bigint,
  input: CreateGoalInput,
): Promise<GoalRecord | null> {
  const existing = await findOwnedGoal(userId, id)

  if (!existing) return null

  return prisma.goal.update({
    where: { id },
    data: {
      habitId: BigInt(input.habitId),
      metric: input.metric,
      targetValue: input.targetValue,
      period: input.period,
      startDate: fromDateKey(input.startDate),
      endDate: input.endDate ? fromDateKey(input.endDate) : null,
    },
    select: goalSelect,
  })
}

export async function deleteOwnedGoal(userId: bigint, id: bigint) {
  const existing = await findOwnedGoal(userId, id)

  if (!existing) return null

  return prisma.goal.delete({ where: { id } })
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
