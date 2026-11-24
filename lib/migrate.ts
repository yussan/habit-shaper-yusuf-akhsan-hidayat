import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const prismaPackagePath = require.resolve('prisma/package.json')
const prismaCliPath = join(dirname(prismaPackagePath), 'build', 'index.js')
const projectRoot = dirname(import.meta.dirname)

export function runMigrations() {
  console.log('Applying database migrations with Prisma...')

  const result = spawnSync(
    process.execPath,
    [prismaCliPath, 'migrate', 'deploy', `--config=${join(projectRoot, 'prisma7.config.ts')}`],
    {
      stdio: 'inherit',
      env: process.env,
      cwd: projectRoot,
    },
  )

  if (result.error) throw result.error
  if (result.signal) throw new Error(`Prisma migration was terminated by ${result.signal}`)
  if (result.status !== 0) {
    throw new Error(`Prisma migration failed with exit code ${result.status ?? 'unknown'}`)
  }

  console.log('Database migrations are up to date.')
}

export function shouldRunMigrationsOnStartup() {
  return process.env.NODE_ENV === 'production' || process.env.RUN_MIGRATIONS === 'true'
}
