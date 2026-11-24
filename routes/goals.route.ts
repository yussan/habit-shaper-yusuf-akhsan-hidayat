import type { FastifyInstance } from 'fastify'

import {
  createGoalHandler,
  deleteGoalHandler,
  listGoalsHandler,
  updateGoalHandler,
} from '../handlers/goal.handler'
import { requireAuth } from '../middlewares/auth.middleware'

export default async function goalRoutes(server: FastifyInstance) {
  server.get('/api/goals', { preHandler: requireAuth }, listGoalsHandler)
  server.post('/api/goals', { preHandler: requireAuth }, createGoalHandler)
  server.patch('/api/goals/:id', { preHandler: requireAuth }, updateGoalHandler)
  server.delete('/api/goals/:id', { preHandler: requireAuth }, deleteGoalHandler)
}
