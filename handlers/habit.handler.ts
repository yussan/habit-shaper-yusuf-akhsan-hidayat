import type { FastifyReply, FastifyRequest } from 'fastify'

import { habitListQuerySchema } from '../client/schemas/habit'
import { toPublicHabit } from '../models/habit.model'
import { listHabits } from '../repositories/habit.repository'

export async function listHabitsHandler(request: FastifyRequest, reply: FastifyReply) {
  const parsed = habitListQuerySchema.safeParse(request.query)

  if (!parsed.success) {
    const issues = parsed.error.flatten().fieldErrors
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, messages]) => [field, messages?.[0]]),
    )

    return reply.code(400).send({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid query parameters',
        fieldErrors,
      },
    })
  }

  if (!request.authUser) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  const { page, limit } = parsed.data
  const { total, habits } = await listHabits(request.authUser.id, parsed.data)

  return reply.send({
    data: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasMore: page * limit < total,
      habits: habits.map(toPublicHabit),
    },
  })
}
