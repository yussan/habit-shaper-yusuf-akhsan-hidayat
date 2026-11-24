import { prisma } from '../lib/prisma'

const userCount = await prisma.user.count()
await prisma.$disconnect()

// Exit 0 when data exists; exit 1 so the entrypoint seeds an empty database.
process.exit(userCount > 0 ? 0 : 1)
