// @fastify/react does not publish TypeScript declarations yet.
declare module '@fastify/react/plugin' {
  import type { Plugin } from 'vite'

  const fastifyReact: () => Plugin
  export default fastifyReact
}
