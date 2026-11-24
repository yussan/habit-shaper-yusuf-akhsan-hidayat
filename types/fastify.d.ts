import 'fastify'

import type { AuthUser } from '../models/user.model'

declare module 'fastify' {
  interface FastifyInstance {
    db: {
      todoList: string[]
    }
  }

  interface FastifyRequest {
    authUser?: AuthUser
  }
}
