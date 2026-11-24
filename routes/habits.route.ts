import type { FastifyInstance } from 'fastify'

import {
  createHabitHandler,
  deleteHabitHandler,
  getHabitHandler,
  listHabitsHandler,
  updateHabitHandler,
} from '../handlers/habit.handler'
import {
  checkInHandler,
  relapseHandler,
  undoCheckInHandler,
  undoRelapseHandler,
} from '../handlers/habitLog.handler'
import { requireAuth } from '../middlewares/auth.middleware'

export default async function habitRoutes(server: FastifyInstance) {
  server.get('/api/habits', { preHandler: requireAuth }, listHabitsHandler)
  server.post('/api/habits', { preHandler: requireAuth }, createHabitHandler)
  server.get('/api/habits/:id', { preHandler: requireAuth }, getHabitHandler)
  server.patch('/api/habits/:id', { preHandler: requireAuth }, updateHabitHandler)
  server.delete('/api/habits/:id', { preHandler: requireAuth }, deleteHabitHandler)
  server.post('/api/habits/:id/check-ins', { preHandler: requireAuth }, checkInHandler)
  server.delete('/api/habits/:id/check-ins', { preHandler: requireAuth }, undoCheckInHandler)
  server.post('/api/habits/:id/relapses', { preHandler: requireAuth }, relapseHandler)
  server.delete('/api/habits/:id/relapses', { preHandler: requireAuth }, undoRelapseHandler)
}
