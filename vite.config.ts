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
    // index.html imports the virtual $app/mount.js, which Vite's dep scanner
    // cannot resolve on disk. Scan the real source files instead.
    entries: ['pages/**/*.{ts,tsx}', 'layouts/**/*.{ts,tsx}', 'components/**/*.{ts,tsx}'],
  },
} satisfies UserConfig

export default config
