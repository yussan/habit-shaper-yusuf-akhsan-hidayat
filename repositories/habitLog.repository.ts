import { prisma } from '../lib/prisma'
import type { HabitLog } from '../generated/prisma/client'

export type LogKind = HabitLog['kind']
export type LogAction = HabitLog['action']

type LatestLog = Pick<HabitLog, 'id' | 'createdAt' | 'action'>

export function findLatestLog(habitId: bigint, date: Date, kind: LogKind) {
  return prisma.habitLog.findFirst({
    where: { habitId, date, kind },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })
}

export async function isLogActive(habitId: bigint, date: Date, kind: LogKind) {
  const log = await findLatestLog(habitId, date, kind)
  return log?.action === 'add'
}

export function createLog(input: {
  habitId: bigint
  date: Date
  kind: LogKind
  action: LogAction
  note?: string | null
}) {
  return prisma.habitLog.create({
    data: {
      habitId: input.habitId,
      date: input.date,
      kind: input.kind,
      action: input.action,
      note: input.note ?? null,
    },
  })
}

/** Maps each active habit to its effective success state for one calendar date. */
export async function findHabitStatesForDate(
  userId: bigint,
  date: Date,
): Promise<Map<bigint, boolean>> {
  const habits = await prisma.habit.findMany({
    where: { userId, archivedAt: null },
    select: {
      id: true,
      type: true,
      logs: {
        where: { date },
        select: { id: true, kind: true, action: true, createdAt: true },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      },
    },
  })

  const states = new Map<bigint, boolean>()

  for (const habit of habits) {
    const latest = new Map<LogKind, LatestLog>()

    for (const log of habit.logs) {
      const current = latest.get(log.kind)
      const isNewer =
        !current ||
        log.createdAt.getTime() > current.createdAt.getTime() ||
        (log.createdAt.getTime() === current.createdAt.getTime() && log.id > current.id)

      if (isNewer) latest.set(log.kind, log)
    }

    const completionActive = latest.get('completion')?.action === 'add'
    const relapseActive = latest.get('relapse')?.action === 'add'
    states.set(habit.id, habit.type === 'build' ? completionActive : !relapseActive)
  }

  return states
}
