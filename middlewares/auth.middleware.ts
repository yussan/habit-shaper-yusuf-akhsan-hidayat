import { createHash } from 'node:crypto'

import type { FastifyReply, FastifyRequest } from 'fastify'

import { SESSION_COOKIE_NAME } from '../models/session.model'
import { toAuthUser } from '../models/user.model'
import { findActiveSessionByTokenHash } from '../repositories/session.repository'
import { findUserById } from '../repositories/user.repository'

function unauthorized(reply: FastifyReply) {
  return reply.code(401).send({
    error: { code: 'UNAUTHORIZED', message: 'Sign in required' },
  })
}

function tokenFromBearerHeader(header: string | undefined) {
  const match = header?.match(/^Bearer\s+(.+)$/i)
  return match?.[1]?.trim()
}

function tokenFromCookieHeader(header: string | undefined) {
  if (!header) return undefined

  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=')
    if (name === SESSION_COOKIE_NAME) {
      return decodeURIComponent(rest.join('='))
    }
  }

  return undefined
}

export function sessionTokenFromRequest(request: FastifyRequest) {
  return (
    tokenFromBearerHeader(request.headers.authorization) ??
    tokenFromCookieHeader(request.headers.cookie)
  )
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const token = sessionTokenFromRequest(request)

  if (!token) return unauthorized(reply)

  const tokenHash = createHash('sha256').update(token).digest('hex')
  const session = await findActiveSessionByTokenHash(tokenHash)

  if (!session) return unauthorized(reply)

  const user = await findUserById(session.userId)

  if (!user) return unauthorized(reply)

  request.authUser = toAuthUser(user)
}
