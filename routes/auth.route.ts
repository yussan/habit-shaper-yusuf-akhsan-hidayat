import type { FastifyInstance } from 'fastify'

import { loginHandler, logoutHandler, registerHandler } from '../handlers/auth.handler'

export default async function authRoutes(server: FastifyInstance) {
  server.post('/api/auth/login', loginHandler)
  server.post('/api/auth/register', registerHandler)
  server.post('/api/auth/logout', logoutHandler)
}
