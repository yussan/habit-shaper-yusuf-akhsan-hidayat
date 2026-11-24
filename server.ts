import Fastify from 'fastify'
import FastifyVite from '@fastify/vite'

import { runMigrations, shouldRunMigrationsOnStartup } from './lib/migrate'
import authRoutes from './routes/auth.route'
import habitRoutes from './routes/habits.route'
import dashboardRoutes from './routes/dashboard.route'
import goalRoutes from './routes/goals.route'

if (shouldRunMigrationsOnStartup()) {
  runMigrations()
}

const server = Fastify({
  logger: {
    transport: {
      target: '@fastify/one-line-logger',
    },
  },
})

await server.register(authRoutes)
await server.register(habitRoutes)
await server.register(dashboardRoutes)
await server.register(goalRoutes)

await server.register(FastifyVite, {
  root: import.meta.dirname,
  renderer: '@fastify/react',
})

server.setErrorHandler((error, _request, reply) => {
  console.error(error)
  reply.send({ error })
})

await server.vite.ready()

server.decorate('db', {
  todoList: ['Do laundry', 'Respond to emails', 'Write report'],
})

server.put<{ Body: string }>('/api/todo/items', (request, reply) => {
  server.db.todoList.push(request.body)
  reply.send({ ok: true })
})

server.delete<{ Body: number }>('/api/todo/items', (request, reply) => {
  server.db.todoList.splice(request.body, 1)
  reply.send({ ok: true })
})

await server.listen({
  host: process.env.HOST ?? '0.0.0.0',
  port: Number(process.env.PORT ?? 3000),
})
