export type ApiFieldErrors = Record<string, string | undefined>

export type ApiErrorBody = {
  error: {
    code: string
    message: string
    fieldErrors?: ApiFieldErrors
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors: ApiFieldErrors

  constructor(status: number, code: string, message: string, fieldErrors: ApiFieldErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export function isAbortError(error: unknown) {
  return error instanceof Error && error.name === 'AbortError'
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (isAbortError(error)) return new ApiError(0, 'ABORTED', 'Request cancelled.')

  return new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server. Please try again.')
}

type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options

  let response: Response
  try {
    response = await fetch(path, {
      method,
      signal,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    throw toApiError(error)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'Unexpected response from the server.')
  }

  if (!response.ok) {
    const apiError = (payload as Partial<ApiErrorBody> | null)?.error
    throw new ApiError(
      response.status,
      apiError?.code ?? 'REQUEST_FAILED',
      apiError?.message ?? 'Request failed. Please try again.',
      apiError?.fieldErrors ?? {},
    )
  }

  if (!payload || typeof payload !== 'object' || !('data' in payload)) {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'Unexpected response from the server.')
  }

  return (payload as { data: T }).data
}

function withQuery(path: string, params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }

  const query = search.toString()
  return query ? `${path}?${query}` : path
}

export type PublicUser = {
  id: string
  email: string
  timezone: string
}

export type LoginData = {
  session: {
    token: string
    tokenType: 'Bearer'
    expiresAt: string
  }
  user: PublicUser
}

export type RegisterData = { user: PublicUser }
export type LogoutData = { ok: boolean }

export type HabitSchedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] }

export type PublicHabit = {
  id: string
  name: string
  type: 'build' | 'break'
  schedule: HabitSchedule
  description: string | null
  color: string | null
  archivedAt: string | null
  createdAt: string
  /** Effective success state for the list/dashboard date. */
  done?: boolean
}

export type HabitPageData = {
  page: number
  limit: number
  date: string
  total: number
  totalPages: number
  hasMore: boolean
  habits: PublicHabit[]
}

export type PublicLog = {
  id: string
  habitId: string
  date: string
  kind: 'completion' | 'relapse'
  action: 'add' | 'remove'
  active: boolean
  note?: string | null
}

export type UndoCheckInData = { habitId: string; date: string; completed: false }
export type UndoRelapseData = { habitId: string; date: string; relapsed: false }

export type DashboardDayState = 'done' | 'partial' | 'missed' | 'future' | 'idle'

export type DashboardData = {
  date: string
  timezone: string
  summary: {
    buildStreak: number
    cleanStreak: number
    weeklyRate: number
    scheduledDays: number
    activeDays: number
    missedDays: number
  }
  week: {
    from: string
    to: string
    completedDays: number
    partialDays: number
    missedDays: number
    futureDays: number
    idleDays: number
    days: Array<{
      date: string
      label: string
      state: DashboardDayState
      scheduled: number
      active: number
      rate: number
    }>
  }
}

export type GoalMetric = 'streak_days' | 'weekly_rate' | 'total_days' | 'max_relapses'
export type GoalPeriod = 'weekly' | 'monthly' | 'overall'
export type GoalStatus = 'active' | 'achieved' | 'missed'

export type PublicGoal = {
  id: string
  habitId: string
  habitName: string
  name: string
  metric: GoalMetric
  targetValue: number
  period: GoalPeriod
  startDate: string
  endDate: string | null
  progress: number
  status: GoalStatus
}

export type GoalListData = { goals: PublicGoal[] }
export type DeletedGoalData = { goal: { id: string; deleted: boolean } }
export type ArchivedHabitData = { habit: { id: string; archivedAt: string } }

export type HabitInput = {
  name: string
  type: 'build' | 'break'
  schedule: HabitSchedule | 'daily' | 'weekdays'
  description?: string | null
  color?: string | null
}

export type HabitUpdateInput = Partial<HabitInput>
export type CreateHabitInput = HabitInput
export type UpdateHabitInput = HabitUpdateInput

export type GoalInput = {
  habitId: string
  metric: GoalMetric
  targetValue: number
  period: GoalPeriod
  startDate: string
  endDate?: string | null
}

export type GoalUpdateInput = Partial<GoalInput>

export const api = {
  login: (email: string, password: string, signal?: AbortSignal) =>
    apiFetch<LoginData>('/api/auth/login', { method: 'POST', body: { email, password }, signal }),

  register: (input: {
    name: string
    email: string
    password: string
    confirmPassword: string
  }, signal?: AbortSignal) =>
    apiFetch<RegisterData>('/api/auth/register', { method: 'POST', body: input, signal }),

  logout: (signal?: AbortSignal) =>
    apiFetch<LogoutData>('/api/auth/logout', { method: 'POST', signal }),

  listHabits: (
    params: { page?: number; limit?: number; date?: string } = {},
    signal?: AbortSignal,
  ) => apiFetch<HabitPageData>(withQuery('/api/habits', params), { signal }),

  getHabit: (id: string, signal?: AbortSignal) =>
    apiFetch<{ habit: PublicHabit }>(`/api/habits/${encodeURIComponent(id)}`, { signal }),

  createHabit: (input: HabitInput, signal?: AbortSignal) =>
    apiFetch<{ habit: PublicHabit }>('/api/habits', { method: 'POST', body: input, signal }),

  updateHabit: (id: string, input: HabitUpdateInput, signal?: AbortSignal) =>
    apiFetch<{ habit: PublicHabit }>(`/api/habits/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: input,
      signal,
    }),

  deleteHabit: (id: string, signal?: AbortSignal) =>
    apiFetch<ArchivedHabitData>(`/api/habits/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      signal,
    }),

  checkIn: (id: string, date?: string, signal?: AbortSignal) =>
    apiFetch<{ log: PublicLog }>(`/api/habits/${encodeURIComponent(id)}/check-ins`, {
      method: 'POST',
      body: date ? { date } : {},
      signal,
    }),

  undoCheckIn: (id: string, date?: string, signal?: AbortSignal) =>
    apiFetch<UndoCheckInData>(`/api/habits/${encodeURIComponent(id)}/check-ins`, {
      method: 'DELETE',
      body: date ? { date } : {},
      signal,
    }),

  relapse: (id: string, date?: string, note?: string | null, signal?: AbortSignal) =>
    apiFetch<{ log: PublicLog }>(`/api/habits/${encodeURIComponent(id)}/relapses`, {
      method: 'POST',
      body: { ...(date ? { date } : {}), ...(note ? { note } : {}) },
      signal,
    }),

  undoRelapse: (id: string, date?: string, signal?: AbortSignal) =>
    apiFetch<UndoRelapseData>(`/api/habits/${encodeURIComponent(id)}/relapses`, {
      method: 'DELETE',
      body: date ? { date } : {},
      signal,
    }),

  getDashboard: (date?: string, signal?: AbortSignal) =>
    apiFetch<DashboardData>(withQuery('/api/dashboard', { date }), { signal }),

  listGoals: (params: { habitId?: string; status?: GoalStatus } = {}, signal?: AbortSignal) =>
    apiFetch<GoalListData>(withQuery('/api/goals', params), { signal }),

  createGoal: (input: GoalInput, signal?: AbortSignal) =>
    apiFetch<{ goal: PublicGoal }>('/api/goals', { method: 'POST', body: input, signal }),

  updateGoal: (id: string, input: GoalUpdateInput, signal?: AbortSignal) =>
    apiFetch<{ goal: PublicGoal }>(`/api/goals/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: input,
      signal,
    }),

  deleteGoal: (id: string, signal?: AbortSignal) =>
    apiFetch<DeletedGoalData>(`/api/goals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      signal,
    }),
}
