import type { FastifyInstance } from 'fastify'

import { dashboardHandler } from '../handlers/dashboard.handler'
import { requireAuth } from '../middlewares/auth.middleware'

export default async function dashboardRoutes(server: FastifyInstance) {
  server.get('/api/dashboard', { preHandler: requireAuth }, dashboardHandler)
}
