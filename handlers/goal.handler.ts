import type { FastifyReply, FastifyRequest } from 'fastify'

import {
  createGoalSchema,
  goalIdParamsSchema,
  goalListQuerySchema,
  updateGoalSchema,
} from '../client/schemas/goal'
import type { CreateGoalInput } from '../client/schemas/goal'
import { buildPublicGoals } from '../domain/goals'
import { addDays, toDateKey, todayInTimezone } from '../domain/dates'
import { prepareHabits, type PreparedHabit } from '../domain/habit-days'
import {
  DASHBOARD_LOG_LOOKBACK_DAYS,
  type DashboardHabitRecord,
} from '../models/dashboard.model'
import type { GoalLogRecord, GoalRecord, PublicGoal } from '../models/goal.model'
import {
  createGoal,
  deleteOwnedGoal,
  findGoalHabitLogs,
  findGoals,
  findOwnedActiveHabit,
  findOwnedGoal,
  updateOwnedGoal,
} from '../repositories/goal.repository'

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
    error: { code: 'NOT_FOUND', message: 'Goal not found' },
  })
}

function parseGoalId(request: FastifyRequest, reply: FastifyReply) {
  const parsed = goalIdParamsSchema.safeParse(request.params)

  if (!parsed.success) {
    validationError(reply, 'Invalid goal id', firstFieldErrors(parsed.error.flatten().fieldErrors))
    return null
  }

  return BigInt(parsed.data.id)
}

function payloadFromBody(body: Record<string, unknown>) {
  const payload: Record<string, unknown> = {}

  for (const field of ['habitId', 'metric', 'targetValue', 'period', 'startDate', 'endDate']) {
    if (field in body) payload[field] = body[field]
  }

  return payload
}

function reportValidation(
  reply: FastifyReply,
  error: { flatten: () => { fieldErrors: Record<string, string[] | undefined>; formErrors: string[] } },
) {
  const issues = error.flatten()
  return validationError(reply, 'Invalid goal payload', {
    ...firstFieldErrors(issues.fieldErrors),
    ...(issues.formErrors.length > 0 ? { form: issues.formErrors[0] } : {}),
  })
}

/** Derive progress/status with the same pipeline used by the list endpoint. */
async function buildGoalResponse(
  userId: bigint,
  goals: GoalRecord[],
  today: Date,
): Promise<PublicGoal[]> {
  let preparedByHabitId = new Map<bigint, PreparedHabit>()

  if (goals.length > 0) {
    let from = addDays(today, -DASHBOARD_LOG_LOOKBACK_DAYS)
    for (const goal of goals) {
      if (goal.startDate.getTime() < from.getTime()) from = goal.startDate
    }

    const logs = await findGoalHabitLogs(
      userId,
      [...new Set(goals.map((goal) => goal.habitId))],
      from,
      today,
    )

    const logsByHabitId = new Map<bigint, GoalLogRecord[]>()
    for (const log of logs) {
      const habitLogs = logsByHabitId.get(log.habitId) ?? []
      habitLogs.push(log)
      logsByHabitId.set(log.habitId, habitLogs)
    }

    const habitsById = new Map<bigint, DashboardHabitRecord>()
    for (const goal of goals) {
      if (habitsById.has(goal.habit.id)) continue

      habitsById.set(goal.habit.id, {
        id: goal.habit.id,
        type: goal.habit.type,
        schedule: goal.habit.schedule,
        logs: logsByHabitId.get(goal.habit.id) ?? [],
      })
    }

    preparedByHabitId = new Map(
      prepareHabits([...habitsById.values()]).map((prepared) => [prepared.habit.id, prepared]),
    )
  }

  return buildPublicGoals(goals, preparedByHabitId, today)
}

/** Merge a partial update onto the stored goal, then re-run full validation. */
function mergeGoalUpdate(
  existing: GoalRecord,
  patch: ReturnType<typeof updateGoalSchema.parse>,
): Record<string, unknown> {
  return {
    habitId: patch.habitId ?? existing.habitId.toString(),
    metric: patch.metric ?? existing.metric,
    targetValue: patch.targetValue ?? existing.targetValue,
    period: patch.period ?? existing.period,
    startDate: patch.startDate ?? toDateKey(existing.startDate),
    endDate:
      patch.endDate !== undefined
        ? patch.endDate
        : existing.endDate
          ? toDateKey(existing.endDate)
          : null,
  }
}

export async function listGoalsHandler(request: FastifyRequest, reply: FastifyReply) {
  const parsed = goalListQuerySchema.safeParse(request.query)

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

  const today = todayInTimezone(request.authUser.timezone)
  const habitId = parsed.data.habitId ? BigInt(parsed.data.habitId) : undefined
  const goals = await findGoals(request.authUser.id, habitId)

  let result = await buildGoalResponse(request.authUser.id, goals, today)

  if (parsed.data.status) {
    result = result.filter((goal) => goal.status === parsed.data.status)
  }

  return reply.send({ data: { goals: result } })
}

export async function createGoalHandler(request: FastifyRequest, reply: FastifyReply) {
  const body = (request.body ?? {}) as Record<string, unknown>
  const parsed = createGoalSchema.safeParse(payloadFromBody(body))

  if (!parsed.success) return reportValidation(reply, parsed.error)

  if (!request.authUser) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  const habitId = BigInt(parsed.data.habitId)
  const ownedHabit = await findOwnedActiveHabit(request.authUser.id, habitId)

  if (!ownedHabit) {
    return reply.code(404).send({
      error: { code: 'NOT_FOUND', message: 'Habit not found' },
    })
  }

  const goal = await createGoal(request.authUser.id, parsed.data)
  const today = todayInTimezone(request.authUser.timezone)
  const [publicGoal] = await buildGoalResponse(request.authUser.id, [goal], today)

  return reply.code(201).send({ data: { goal: publicGoal } })
}

export async function updateGoalHandler(request: FastifyRequest, reply: FastifyReply) {
  const id = parseGoalId(request, reply)

  if (id === null) return reply

  const body = (request.body ?? {}) as Record<string, unknown>
  const patch = updateGoalSchema.safeParse(payloadFromBody(body))

  if (!patch.success) return reportValidation(reply, patch.error)

  if (!request.authUser) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  const existing = await findOwnedGoal(request.authUser.id, id)

  if (!existing) return notFound(reply)

  const candidate = createGoalSchema.safeParse(mergeGoalUpdate(existing, patch.data))

  if (!candidate.success) return reportValidation(reply, candidate.error)

  if (candidate.data.habitId !== existing.habitId.toString()) {
    const ownedHabit = await findOwnedActiveHabit(
      request.authUser.id,
      BigInt(candidate.data.habitId),
    )

    if (!ownedHabit) {
      return reply.code(404).send({
        error: { code: 'NOT_FOUND', message: 'Habit not found' },
      })
    }
  }

  const updated = await updateOwnedGoal(request.authUser.id, id, candidate.data as CreateGoalInput)

  if (!updated) return notFound(reply)

  const today = todayInTimezone(request.authUser.timezone)
  const [publicGoal] = await buildGoalResponse(request.authUser.id, [updated], today)

  return reply.send({ data: { goal: publicGoal } })
}

export async function deleteGoalHandler(request: FastifyRequest, reply: FastifyReply) {
  const id = parseGoalId(request, reply)

  if (id === null) return reply

  if (!request.authUser) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  const deleted = await deleteOwnedGoal(request.authUser.id, id)

  if (!deleted) return notFound(reply)

  return reply.send({ data: { goal: { id: deleted.id.toString(), deleted: true } } })
}
