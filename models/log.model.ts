import type { HabitLog } from '../generated/prisma/client'

/** Raw log row needed for API responses. */
export type HabitLogRecord = Pick<
  HabitLog,
  'id' | 'habitId' | 'date' | 'kind' | 'action' | 'note' | 'createdAt'
>

/** Safe log shape returned by API responses (BigInt ids and dates stringified). */
export type PublicLog = {
  id: string
  habitId: string
  date: string
  kind: 'completion' | 'relapse'
  action: 'add' | 'remove'
  active: boolean
  note?: string | null
}

export function toPublicLog(log: HabitLogRecord): PublicLog {
  return {
    id: log.id.toString(),
    habitId: log.habitId.toString(),
    date: log.date.toISOString().slice(0, 10),
    kind: log.kind,
    action: log.action,
    active: log.action === 'add',
    note: log.note,
  }
}
