import type { FastifyInstance } from 'fastify'

import { listGoalsHandler } from '../handlers/goal.handler'
import { requireAuth } from '../middlewares/auth.middleware'

export default async function goalRoutes(server: FastifyInstance) {
  server.get('/api/goals', { preHandler: requireAuth }, listGoalsHandler)
}
