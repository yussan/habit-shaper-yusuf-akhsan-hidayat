import { prisma } from '../lib/prisma'
import type { CreateSessionInput } from '../models/session.model'

export async function createSession(input: CreateSessionInput) {
  return prisma.session.create({
    data: input,
    select: { id: true, expiresAt: true },
  })
}
