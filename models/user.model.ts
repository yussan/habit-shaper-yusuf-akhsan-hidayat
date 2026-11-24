import type { User } from '../generated/prisma/client'

/** Database shape for a user, including the hash needed by the login handler. */
export type UserRecord = Pick<User, 'id' | 'email' | 'passwordHash' | 'timezone'>

/** User shape attached to authenticated Fastify requests. */
export type AuthUser = {
  id: bigint
  email: string
  timezone: string
}

export function toAuthUser(user: Pick<UserRecord, 'id' | 'email' | 'timezone'>): AuthUser {
  return {
    id: user.id,
    email: user.email,
    timezone: user.timezone,
  }
}

/** Safe user shape returned by API responses (BigInt ids become strings). */
export type PublicUser = {
  id: string
  email: string
  timezone: string
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id.toString(),
    email: user.email,
    timezone: user.timezone,
  }
}
