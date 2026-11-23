import { resolve } from 'node:path'

import viteReact from '@vitejs/plugin-react'
import viteFastifyReact from '@fastify/react/plugin'
import type { UserConfig } from 'vite'

const config = {
  root: resolve(import.meta.dirname, 'client'),
  plugins: [viteReact(), viteFastifyReact()],
  ssr: {
    external: ['use-sync-external-store'],
  },
  optimizeDeps: {
    // @fastify/react serves $app/* as virtual modules. Vite's cold-start
    // scanner cannot resolve them from index.html, so skip discovery.
    noDiscovery: true,
  },
} satisfies UserConfig

export default config
