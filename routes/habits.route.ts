import type { FastifyInstance } from 'fastify'

import { createHabitHandler, listHabitsHandler } from '../handlers/habit.handler'
import { requireAuth } from '../middlewares/auth.middleware'

export default async function habitRoutes(server: FastifyInstance) {
  server.get('/api/habits', { preHandler: requireAuth }, listHabitsHandler)
  server.post('/api/habits', { preHandler: requireAuth }, createHabitHandler)
}
