import type { FastifyReply, FastifyRequest } from 'fastify'

import { createHabitSchema, habitListQuerySchema } from '../client/schemas/habit'
import { toPublicHabit } from '../models/habit.model'
import { createHabit, listHabits } from '../repositories/habit.repository'

function firstFieldErrors(issues: Record<string, string[] | undefined>) {
  return Object.fromEntries(
    Object.entries(issues).map(([field, messages]) => [field, messages?.[0]]),
  )
}

function validationError(reply: FastifyReply, message: string, fieldErrors: Record<string, string | undefined>) {
  return reply.code(400).send({
    error: {
      code: 'VALIDATION_ERROR',
      message,
      fieldErrors,
    },
  })
}

export async function listHabitsHandler(request: FastifyRequest, reply: FastifyReply) {
  const parsed = habitListQuerySchema.safeParse(request.query)

  if (!parsed.success) {
    return validationError(
      reply,
      'Invalid query parameters',
      firstFieldErrors(parsed.error.flatten().fieldErrors),
    )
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

export async function createHabitHandler(request: FastifyRequest, reply: FastifyReply) {
  const body = (request.body ?? {}) as Record<string, unknown>
  const parsed = createHabitSchema.safeParse({
    name: typeof body.name === 'string' ? body.name : '',
    type: body.type,
    schedule: body.schedule,
    description: body.description,
    color: body.color,
  })

  if (!parsed.success) {
    return validationError(
      reply,
      'Invalid habit payload',
      firstFieldErrors(parsed.error.flatten().fieldErrors),
    )
  }

  if (!request.authUser) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  const habit = await createHabit(request.authUser.id, parsed.data)

  return reply.code(201).send({ data: { habit: toPublicHabit(habit) } })
}
