export const SESSION_COOKIE_NAME = 'habit_shaper_session'
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60

/** Database shape for a session row. The raw token never reaches the database. */
export type CreateSessionInput = {
  userId: bigint
  tokenHash: string
  expiresAt: Date
}

/** Raw token returned once to the login client; only its hash is stored. */
export type SessionTokenData = {
  token: string
  tokenType: 'Bearer'
  expiresAt: string
}
