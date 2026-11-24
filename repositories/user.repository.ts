import { prisma } from '../lib/prisma'
import type { UserRecord } from '../models/user.model'

const authUserSelect = {
  id: true,
  email: true,
  timezone: true,
} as const

export async function findAuthUserByEmail(email: string): Promise<UserRecord | null> {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: {
      ...authUserSelect,
      passwordHash: true,
    },
  })
}

export async function createUser(input: {
  email: string
  passwordHash: string
  timezone: string
}): Promise<UserRecord> {
  return prisma.user.create({
    data: input,
    select: {
      ...authUserSelect,
      passwordHash: true,
    },
  })
}

export async function findUserById(id: bigint) {
  return prisma.user.findUnique({
    where: { id },
    select: authUserSelect,
  })
}
