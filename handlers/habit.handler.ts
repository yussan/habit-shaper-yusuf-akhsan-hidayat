import type { FastifyReply, FastifyRequest } from 'fastify'

import {
  createHabitSchema,
  habitIdParamsSchema,
  habitListQuerySchema,
  updateHabitSchema,
} from '../client/schemas/habit'
import { fromDateKey, todayInTimezone, toDateKey } from '../domain/dates'
import { toPublicHabit } from '../models/habit.model'
import {
  archiveOwnedHabit,
  createHabit,
  findOwnedActiveHabit,
  listHabits,
  updateOwnedHabit,
} from '../repositories/habit.repository'
import { findHabitStatesForDate } from '../repositories/habitLog.repository'

function firstFieldErrors(issues: Record<string, string[] | undefined>) {
  return Object.fromEntries(
    Object.entries(issues).map(([field, messages]) => [field, messages?.[0]]),
  )
}

function validationError(
  reply: FastifyReply,
  message: string,
  fieldErrors: Record<string, string | undefined>,
) {
  return reply.code(400).send({
    error: {
      code: 'VALIDATION_ERROR',
      message,
      fieldErrors,
    },
  })
}

function notFound(reply: FastifyReply) {
  return reply.code(404).send({
    error: { code: 'NOT_FOUND', message: 'Habit not found' },
  })
}

function parseHabitId(request: FastifyRequest, reply: FastifyReply) {
  const parsed = habitIdParamsSchema.safeParse(request.params)

  if (!parsed.success) {
    validationError(reply, 'Invalid habit id', firstFieldErrors(parsed.error.flatten().fieldErrors))
    return null
  }

  return BigInt(parsed.data.id)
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
  const date = parsed.data.date
    ? fromDateKey(parsed.data.date)
    : todayInTimezone(request.authUser.timezone)
  const { total, habits } = await listHabits(request.authUser.id, { ...parsed.data, date })

  return reply.send({
    data: {
      page,
      limit,
      date: toDateKey(date),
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

export async function getHabitHandler(request: FastifyRequest, reply: FastifyReply) {
  const id = parseHabitId(request, reply)

  if (id === null) return reply

  if (!request.authUser) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  const habit = await findOwnedActiveHabit(request.authUser.id, id)

  if (!habit) return notFound(reply)

  const states = await findHabitStatesForDate(
    request.authUser.id,
    todayInTimezone(request.authUser.timezone),
  )

  return reply.send({
    data: { habit: toPublicHabit({ ...habit, done: states.get(habit.id) ?? false }) },
  })
}

export async function updateHabitHandler(request: FastifyRequest, reply: FastifyReply) {
  const id = parseHabitId(request, reply)

  if (id === null) return reply

  const body = (request.body ?? {}) as Record<string, unknown>
  const payload: Record<string, unknown> = {}

  for (const field of ['name', 'schedule', 'description', 'color']) {
    if (field in body) payload[field] = body[field]
  }

  const parsed = updateHabitSchema.safeParse(payload)

  if (!parsed.success) {
    const errors = parsed.error.flatten()
    return validationError(
      reply,
      'Invalid habit payload',
      {
        ...firstFieldErrors(errors.fieldErrors),
        ...(errors.formErrors.length > 0 ? { form: errors.formErrors[0] } : {}),
      },
    )
  }

  if (!request.authUser) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  const habit = await updateOwnedHabit(request.authUser.id, id, parsed.data)

  if (!habit) return notFound(reply)

  return reply.send({ data: { habit: toPublicHabit(habit) } })
}

export async function deleteHabitHandler(request: FastifyRequest, reply: FastifyReply) {
  const id = parseHabitId(request, reply)

  if (id === null) return reply

  if (!request.authUser) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  const habit = await archiveOwnedHabit(request.authUser.id, id)

  if (!habit) return notFound(reply)

  return reply.send({
    data: {
      habit: {
        id: habit.id.toString(),
        archivedAt: habit.archivedAt?.toISOString() ?? null,
      },
    },
  })
}
