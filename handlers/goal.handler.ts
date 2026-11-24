import type { FastifyReply, FastifyRequest } from 'fastify'

import { goalListQuerySchema } from '../client/schemas/goal'
import { buildPublicGoals } from '../domain/goals'
import { addDays, todayInTimezone } from '../domain/dates'
import { prepareHabits, type PreparedHabit } from '../domain/habit-days'
import { DASHBOARD_LOG_LOOKBACK_DAYS, type DashboardHabitRecord } from '../models/dashboard.model'
import type { GoalLogRecord } from '../models/goal.model'
import { findGoalHabitLogs, findGoals } from '../repositories/goal.repository'

export async function listGoalsHandler(request: FastifyRequest, reply: FastifyReply) {
  const parsed = goalListQuerySchema.safeParse(request.query)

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

  const today = todayInTimezone(request.authUser.timezone)
  const habitId = parsed.data.habitId ? BigInt(parsed.data.habitId) : undefined
  const goals = await findGoals(request.authUser.id, habitId)

  let preparedByHabitId = new Map<bigint, PreparedHabit>()

  if (goals.length > 0) {
    let from = addDays(today, -DASHBOARD_LOG_LOOKBACK_DAYS)
    for (const goal of goals) {
      if (goal.startDate.getTime() < from.getTime()) from = goal.startDate
    }

    const logs = await findGoalHabitLogs(
      request.authUser.id,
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

  let result = buildPublicGoals(goals, preparedByHabitId, today)

  if (parsed.data.status) {
    result = result.filter((goal) => goal.status === parsed.data.status)
  }

  return reply.send({ data: { goals: result } })
}
