import { prisma } from '../lib/prisma'
import type { UserRecord } from '../models/user.model'

export async function findAuthUserByEmail(email: string): Promise<UserRecord | null> {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      timezone: true,
    },
  })
}
