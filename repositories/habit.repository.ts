import { prisma } from '../lib/prisma'
import type { CreateHabitInput, UpdateHabitInput } from '../client/schemas/habit'
import { findHabitStatesForDate } from './habitLog.repository'

type ListHabitsOptions = {
  page: number
  limit: number
  date?: Date
}

export async function listHabits(userId: bigint, { page, limit, date }: ListHabitsOptions) {
  const where = { userId, archivedAt: null }
  const skip = (page - 1) * limit

  const [total, rows] = await prisma.$transaction([
    prisma.habit.count({ where }),
    prisma.habit.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ])

  const states = date ? await findHabitStatesForDate(userId, date) : null
  const habits = rows.map((habit) => ({
    ...habit,
    ...(states ? { done: states.get(habit.id) ?? false } : {}),
  }))

  return { total, habits }
}

export async function createHabit(userId: bigint, input: CreateHabitInput) {
  return prisma.habit.create({
    data: {
      userId,
      name: input.name,
      type: input.type,
      schedule: input.schedule,
      description: input.description,
      color: input.color,
    },
  })
}

export function findOwnedActiveHabit(userId: bigint, id: bigint) {
  return prisma.habit.findFirst({ where: { id, userId, archivedAt: null } })
}

export async function updateOwnedHabit(userId: bigint, id: bigint, input: UpdateHabitInput) {
  const existing = await findOwnedActiveHabit(userId, id)

  if (!existing) return null

  return prisma.habit.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.schedule !== undefined ? { schedule: input.schedule } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    },
  })
}

export async function archiveOwnedHabit(userId: bigint, id: bigint) {
  const existing = await findOwnedActiveHabit(userId, id)

  if (!existing) return null

  return prisma.habit.update({
    where: { id },
    data: { archivedAt: new Date() },
  })
}
