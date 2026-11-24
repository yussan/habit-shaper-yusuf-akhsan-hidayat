import type { FastifyInstance } from 'fastify'

import { loginHandler } from '../handlers/auth.handler'

export default async function authRoutes(server: FastifyInstance) {
  server.post('/api/auth/login', loginHandler)
}
