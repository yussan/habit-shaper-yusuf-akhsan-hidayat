import type { FastifyReply, FastifyRequest } from 'fastify'

import {
  checkInBodySchema,
  habitIdParamsSchema,
  relapseBodySchema,
} from '../client/schemas/habit'
import { fromDateKey, todayInTimezone, toDateKey } from '../domain/dates'
import { toPublicLog } from '../models/log.model'
import { findOwnedActiveHabit } from '../repositories/habit.repository'
import { createLog, isLogActive } from '../repositories/habitLog.repository'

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
    error: { code: 'VALIDATION_ERROR', message, fieldErrors },
  })
}

function unauthorized(reply: FastifyReply) {
  return reply.code(401).send({
    error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
  })
}

function notFound(reply: FastifyReply) {
  return reply.code(404).send({
    error: { code: 'NOT_FOUND', message: 'Habit not found' },
  })
}

function conflict(reply: FastifyReply, message: string) {
  return reply.code(409).send({ error: { code: 'CONFLICT', message } })
}

function parseHabitId(request: FastifyRequest, reply: FastifyReply) {
  const parsed = habitIdParamsSchema.safeParse(request.params)

  if (!parsed.success) {
    validationError(reply, 'Invalid habit id', firstFieldErrors(parsed.error.flatten().fieldErrors))
    return null
  }

  return BigInt(parsed.data.id)
}

function resolveDate(request: FastifyRequest, reply: FastifyReply, value: string | undefined) {
  const todayKey = toDateKey(todayInTimezone(request.authUser!.timezone))
  const dateKey = value ?? todayKey

  if (dateKey > todayKey) {
    return {
      ok: false as const,
      error: validationError(reply, 'Invalid log date', { date: 'Date cannot be in the future' }),
    }
  }

  return { ok: true as const, dateKey, date: fromDateKey(dateKey) }
}

export async function checkInHandler(request: FastifyRequest, reply: FastifyReply) {
  const id = parseHabitId(request, reply)

  if (id === null) return reply
  if (!request.authUser) return unauthorized(reply)

  const parsed = checkInBodySchema.safeParse(request.body ?? {})
  if (!parsed.success) {
    return validationError(
      reply,
      'Invalid check-in payload',
      firstFieldErrors(parsed.error.flatten().fieldErrors),
    )
  }

  const resolved = resolveDate(request, reply, parsed.data.date)
  if (!resolved.ok) return resolved.error

  const habit = await findOwnedActiveHabit(request.authUser.id, id)
  if (!habit) return notFound(reply)
  if (habit.type !== 'build') {
    return conflict(reply, 'Check-ins are only available for build habits')
  }
  if (await isLogActive(id, resolved.date, 'completion')) {
    return conflict(reply, 'Completion already recorded for this date')
  }

  const log = await createLog({
    habitId: id,
    date: resolved.date,
    kind: 'completion',
    action: 'add',
  })

  return reply.code(201).send({ data: { log: toPublicLog(log) } })
}

export async function undoCheckInHandler(request: FastifyRequest, reply: FastifyReply) {
  const id = parseHabitId(request, reply)

  if (id === null) return reply
  if (!request.authUser) return unauthorized(reply)

  const parsed = checkInBodySchema.safeParse(request.body ?? {})
  if (!parsed.success) {
    return validationError(
      reply,
      'Invalid check-in payload',
      firstFieldErrors(parsed.error.flatten().fieldErrors),
    )
  }

  const resolved = resolveDate(request, reply, parsed.data.date)
  if (!resolved.ok) return resolved.error

  const habit = await findOwnedActiveHabit(request.authUser.id, id)
  if (!habit) return notFound(reply)
  if (habit.type !== 'build') {
    return conflict(reply, 'Check-ins are only available for build habits')
  }
  if (!(await isLogActive(id, resolved.date, 'completion'))) {
    return conflict(reply, 'No active completion to undo')
  }

  await createLog({ habitId: id, date: resolved.date, kind: 'completion', action: 'remove' })

  return reply.send({
    data: { habitId: id.toString(), date: resolved.dateKey, completed: false },
  })
}

export async function relapseHandler(request: FastifyRequest, reply: FastifyReply) {
  const id = parseHabitId(request, reply)

  if (id === null) return reply
  if (!request.authUser) return unauthorized(reply)

  const parsed = relapseBodySchema.safeParse(request.body ?? {})
  if (!parsed.success) {
    return validationError(
      reply,
      'Invalid relapse payload',
      firstFieldErrors(parsed.error.flatten().fieldErrors),
    )
  }

  const resolved = resolveDate(request, reply, parsed.data.date)
  if (!resolved.ok) return resolved.error

  const habit = await findOwnedActiveHabit(request.authUser.id, id)
  if (!habit) return notFound(reply)
  if (habit.type !== 'break') {
    return conflict(reply, 'Relapses are only available for break habits')
  }
  if (await isLogActive(id, resolved.date, 'relapse')) {
    return conflict(reply, 'Relapse already recorded for this date')
  }

  const log = await createLog({
    habitId: id,
    date: resolved.date,
    kind: 'relapse',
    action: 'add',
    note: parsed.data.note ?? null,
  })

  return reply.code(201).send({ data: { log: toPublicLog(log) } })
}

export async function undoRelapseHandler(request: FastifyRequest, reply: FastifyReply) {
  const id = parseHabitId(request, reply)

  if (id === null) return reply
  if (!request.authUser) return unauthorized(reply)

  const parsed = relapseBodySchema.safeParse(request.body ?? {})
  if (!parsed.success) {
    return validationError(
      reply,
      'Invalid relapse payload',
      firstFieldErrors(parsed.error.flatten().fieldErrors),
    )
  }

  const resolved = resolveDate(request, reply, parsed.data.date)
  if (!resolved.ok) return resolved.error

  const habit = await findOwnedActiveHabit(request.authUser.id, id)
  if (!habit) return notFound(reply)
  if (habit.type !== 'break') {
    return conflict(reply, 'Relapses are only available for break habits')
  }
  if (!(await isLogActive(id, resolved.date, 'relapse'))) {
    return conflict(reply, 'No active relapse to undo')
  }

  await createLog({ habitId: id, date: resolved.date, kind: 'relapse', action: 'remove' })

  return reply.send({
    data: { habitId: id.toString(), date: resolved.dateKey, relapsed: false },
  })
}
