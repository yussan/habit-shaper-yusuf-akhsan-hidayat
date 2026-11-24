import type { FastifyReply, FastifyRequest } from 'fastify'

import { dashboardQuerySchema } from '../client/schemas/dashboard'
import { buildDashboardData } from '../domain/dashboard'
import { addDays, fromDateKey, startOfIsoWeek, todayInTimezone } from '../domain/dates'
import { DASHBOARD_LOG_LOOKBACK_DAYS } from '../models/dashboard.model'
import { findDashboardHabits } from '../repositories/dashboard.repository'

export async function dashboardHandler(request: FastifyRequest, reply: FastifyReply) {
  const parsed = dashboardQuerySchema.safeParse(request.query)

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

  const today = parsed.data.date
    ? fromDateKey(parsed.data.date)
    : todayInTimezone(request.authUser.timezone)

  const weekStart = startOfIsoWeek(today)
  const habits = await findDashboardHabits(
    request.authUser.id,
    addDays(today, -DASHBOARD_LOG_LOOKBACK_DAYS),
    addDays(weekStart, 6),
  )

  return reply.send({
    data: buildDashboardData(habits, today, request.authUser.timezone),
  })
}
