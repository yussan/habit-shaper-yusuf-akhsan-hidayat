import { prisma } from '../lib/prisma'
import type { CreateSessionInput } from '../models/session.model'

export async function createSession(input: CreateSessionInput) {
  return prisma.session.create({
    data: input,
    select: { id: true, expiresAt: true },
  })
}

export async function findActiveSessionByTokenHash(tokenHash: string) {
  return prisma.session.findFirst({
    where: {
      tokenHash,
      expiresAt: { gt: new Date() },
    },
    select: { userId: true, expiresAt: true },
  })
}

export async function deleteSessionByTokenHash(tokenHash: string) {
  return prisma.session.deleteMany({ where: { tokenHash } })
}
