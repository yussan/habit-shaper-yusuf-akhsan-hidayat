import { createHash, randomBytes } from 'node:crypto'

import type { FastifyReply, FastifyRequest } from 'fastify'
import bcrypt from 'bcryptjs'

import { loginSchema } from '../client/schemas/login'
import { registerSchema } from '../client/schemas/register'
import { sessionTokenFromRequest } from '../middlewares/auth.middleware'
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  type SessionTokenData,
} from '../models/session.model'
import { toPublicUser } from '../models/user.model'
import {
  createSession,
  deleteSessionByTokenHash,
  findActiveSessionByTokenHash,
} from '../repositories/session.repository'
import { createUser, findAuthUserByEmail } from '../repositories/user.repository'

// Keeps missing-user checks about as expensive as a real bcrypt comparison.
const fallbackHash = bcrypt.hashSync('not-a-real-password', 12)

function shouldUseSecureCookie(request: FastifyRequest) {
  // Explicit override is useful behind a TLS-terminating proxy. Otherwise only
  // mark the cookie Secure when this request actually arrived over HTTPS; a
  // Secure cookie is not sent back over plain HTTP (e.g. Docker on localhost).
  if (process.env.COOKIE_SECURE === 'true') return true
  if (process.env.COOKIE_SECURE === 'false') return false
  return request.protocol === 'https'
}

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

  if (shouldUseSecureCookie(request)) cookieParts.push('Secure')

  reply.header('Set-Cookie', cookieParts.join('; '))

  const session: SessionTokenData = {
    token,
    tokenType: 'Bearer',
    expiresAt: expiresAt.toISOString(),
  }

  return reply.send({ data: { session, user: toPublicUser(user) } })
}

export async function registerHandler(request: FastifyRequest, reply: FastifyReply) {
  const body = (request.body ?? {}) as Record<string, unknown>
  const parsed = registerSchema.safeParse({
    name: typeof body.name === 'string' ? body.name.trim() : '',
    email: typeof body.email === 'string' ? body.email.trim() : '',
    password: typeof body.password === 'string' ? body.password : '',
    confirmPassword: typeof body.confirmPassword === 'string' ? body.confirmPassword : '',
  })

  if (!parsed.success) {
    const issues = parsed.error.flatten().fieldErrors
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, messages]) => [field, messages?.[0]]),
    )

    return reply.code(400).send({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid register payload',
        fieldErrors,
      },
    })
  }

  const email = parsed.data.email.toLowerCase()
  const existing = await findAuthUserByEmail(email)

  if (existing) {
    return reply.code(409).send({
      error: { code: 'CONFLICT', message: 'Email is already registered' },
    })
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12)

  try {
    const user = await createUser({
      email,
      passwordHash,
      timezone: 'UTC',
    })

    return reply.code(201).send({ data: { user: toPublicUser(user) } })
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      return reply.code(409).send({
        error: { code: 'CONFLICT', message: 'Email is already registered' },
      })
    }

    throw error
  }
}

export async function logoutHandler(request: FastifyRequest, reply: FastifyReply) {
  const token = sessionTokenFromRequest(request)

  if (!token) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  const tokenHash = createHash('sha256').update(token).digest('hex')
  const session = await findActiveSessionByTokenHash(tokenHash)

  if (!session) {
    return reply.code(401).send({
      error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
    })
  }

  await deleteSessionByTokenHash(tokenHash)

  const clearCookieParts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ]

  if (shouldUseSecureCookie(request)) clearCookieParts.push('Secure')

  reply.header('Set-Cookie', clearCookieParts.join('; '))

  return reply.send({ data: { ok: true } })
}
