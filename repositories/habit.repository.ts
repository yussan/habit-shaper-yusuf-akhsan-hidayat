import { prisma } from '../lib/prisma'
import type { HabitListQuery } from '../client/schemas/habit'

export async function listHabits(userId: bigint, { page, limit }: HabitListQuery) {
  const where = { userId, archivedAt: null }
  const skip = (page - 1) * limit

  const [total, habits] = await prisma.$transaction([
    prisma.habit.count({ where }),
    prisma.habit.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ])

  return { total, habits }
}
