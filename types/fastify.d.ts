import 'fastify'

declare module 'fastify' {
  interface FastifyInstance {
    db: {
      todoList: string[]
    }
  }
}
