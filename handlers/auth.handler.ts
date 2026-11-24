import { createHash, randomBytes } from 'node:crypto'

import type { FastifyReply, FastifyRequest } from 'fastify'
import bcrypt from 'bcryptjs'

import { loginSchema } from '../client/schemas/login'
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  type SessionTokenData,
} from '../models/session.model'
import { toPublicUser } from '../models/user.model'
import { createSession } from '../repositories/session.repository'
import { findAuthUserByEmail } from '../repositories/user.repository'

// Keeps missing-user checks about as expensive as a real bcrypt comparison.
const fallbackHash = bcrypt.hashSync('not-a-real-password', 12)

export async function loginHandler(request: FastifyRequest, reply: FastifyReply) {
  const body = (request.body ?? {}) as Record<string, unknown>
  const parsed = loginSchema.safeParse({
    email: typeof body.email === 'string' ? body.email.trim() : '',
    password: typeof body.password === 'string' ? body.password : '',
  })

  if (!parsed.success) {
    const issues = parsed.error.flatten().fieldErrors
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, messages]) => [field, messages?.[0]]),
    )

    return reply.code(400).send({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid login payload',
        fieldErrors,
      },
    })
  }

  const { email, password } = parsed.data
  const user = await findAuthUserByEmail(email)
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? fallbackHash)

  if (!user || !passwordMatches) {
    return reply.code(401).send({
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      },
    })
  }

  const token = randomBytes(32).toString('base64url')
  const tokenHash = createHash('sha256').update(token).digest('hex')
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000)

  await createSession({ userId: user.id, tokenHash, expiresAt })

  const cookieParts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`,
    `Expires=${expiresAt.toUTCString()}`,
  ]

  if (process.env.NODE_ENV === 'production') cookieParts.push('Secure')

  reply.header('Set-Cookie', cookieParts.join('; '))

  const session: SessionTokenData = {
    token,
    tokenType: 'Bearer',
    expiresAt: expiresAt.toISOString(),
  }

  return reply.send({ data: { session, user: toPublicUser(user) } })
}
