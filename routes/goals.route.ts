import type { FastifyInstance } from 'fastify'

import { createGoalHandler, listGoalsHandler } from '../handlers/goal.handler'
import { requireAuth } from '../middlewares/auth.middleware'

export default async function goalRoutes(server: FastifyInstance) {
  server.get('/api/goals', { preHandler: requireAuth }, listGoalsHandler)
  server.post('/api/goals', { preHandler: requireAuth }, createGoalHandler)
}
