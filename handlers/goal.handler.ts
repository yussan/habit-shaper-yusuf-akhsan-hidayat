import type { FastifyReply, FastifyRequest } from 'fastify'

import { createGoalSchema, goalListQuerySchema } from '../client/schemas/goal'
import { buildPublicGoals } from '../domain/goals'
import { addDays, todayInTimezone } from '../domain/dates'
import { prepareHabits, type PreparedHabit } from '../domain/habit-days'
import {
  DASHBOARD_LOG_LOOKBACK_DAYS,
  type DashboardHabitRecord,
} from '../models/dashboard.model'
import type { GoalLogRecord, GoalRecord, PublicGoal } from '../models/goal.model'
import { createGoal, findGoalHabitLogs, findGoals, findOwnedActiveHabit } from '../repositories/goal.repository'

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
  const parsed = createGoalSchema.safeParse({
    habitId: body.habitId,
    metric: body.metric,
    targetValue: body.targetValue,
    period: body.period,
    startDate: body.startDate,
    endDate: body.endDate,
  })

  if (!parsed.success) {
    const issues = parsed.error.flatten()
    return validationError(reply, 'Invalid goal payload', {
      ...firstFieldErrors(issues.fieldErrors),
      ...(issues.formErrors.length > 0 ? { form: issues.formErrors[0] } : {}),
    })
  }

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
