import bcrypt from 'bcryptjs'

import { prisma } from '../lib/prisma'

const email = process.env.SEED_USER_EMAIL ?? 'demo@habitshaper.test'
const password = process.env.SEED_USER_PASSWORD ?? 'password123'

const today = startOfUtcDay(new Date())

type HabitDefinition = {
  key: string
  name: string
  type: 'build' | 'break'
  schedule: { kind: 'daily' } | { kind: 'weekdays'; days: number[] }
  description: string
  color: string
  summary: string
}

type LogDefinition = {
  habitKey: string
  date: Date
  kind: 'completion' | 'relapse'
  note?: string
}

type GoalDefinition = {
  habitKey: string
  name: string
  metric: 'streak_days' | 'weekly_rate' | 'total_days' | 'max_relapses'
  targetValue: number
  period: 'weekly' | 'monthly' | 'overall'
  startDate: Date
  endDate: Date | null
  summary: string
}

const habitDefinitions: HabitDefinition[] = [
  {
    key: 'meditation',
    name: 'Morning meditation',
    type: 'build',
    schedule: { kind: 'daily' },
    description: 'Ten quiet minutes before checking the phone.',
    color: '#06b6d4',
    summary: '12-day completion streak · done today',
  },
  {
    key: 'reading',
    name: 'Read 20 pages',
    type: 'build',
    schedule: { kind: 'daily' },
    description: 'Keep the reading streak going, one chapter at a time.',
    color: '#3b82f6',
    summary: '6-day completion streak · pending today',
  },
  {
    key: 'exercise',
    name: 'Exercise',
    type: 'build',
    schedule: { kind: 'weekdays', days: [1, 3, 5] },
    description: 'Strength or cardio on Mondays, Wednesdays, and Fridays.',
    color: '#8b5cf6',
    summary: '3 recent sessions · Mon/Wed/Fri schedule',
  },
  {
    key: 'noDoomscrolling',
    name: 'No doomscrolling',
    type: 'break',
    schedule: { kind: 'daily' },
    description: 'No endless scrolling after bedtime.',
    color: '#f43f5e',
    summary: '4 clean days · clean today',
  },
]

const logDefinitions: LogDefinition[] = []

addLogs(
  'meditation',
  Array.from({ length: 12 }, (_, index) => addDays(today, -index)),
  'completion',
)

addLogs(
  'reading',
  Array.from({ length: 6 }, (_, index) => addDays(today, -(index + 1))),
  'completion',
)

addLogs('exercise', previousScheduledDays(3, [1, 3, 5]), 'completion')

addLogs(
  'noDoomscrolling',
  [addDays(today, -4), addDays(today, -12), addDays(today, -20)],
  'relapse',
  'Doomscrolled in bed',
)

const goalDefinitions: GoalDefinition[] = [
  {
    habitKey: 'meditation',
    name: 'Meditate 20 days',
    metric: 'streak_days',
    targetValue: 20,
    period: 'overall',
    startDate: addDays(today, -30),
    endDate: null,
    summary: '12 / 20 days',
  },
  {
    habitKey: 'reading',
    name: 'Read 30 days',
    metric: 'total_days',
    targetValue: 30,
    period: 'monthly',
    startDate: startOfMonth(today),
    endDate: endOfMonth(today),
    summary: '6 / 30 days this month',
  },
  {
    habitKey: 'meditation',
    name: '80% weekly completion',
    metric: 'weekly_rate',
    targetValue: 80,
    period: 'weekly',
    startDate: startOfWeek(today),
    endDate: endOfWeek(today),
    summary: '80% target for the current week',
  },
  {
    habitKey: 'noDoomscrolling',
    name: '4 clean days',
    metric: 'streak_days',
    targetValue: 4,
    period: 'monthly',
    startDate: startOfMonth(today),
    endDate: endOfMonth(today),
    summary: '4 / 4 clean days',
  },
]

async function main() {
  const passwordHash = await bcrypt.hash(password, 12)

  // Upsert so the printed password always works, even if the seed is re-run.
  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, passwordHash, timezone: 'UTC' },
  })

  // Demo data is reset on every run so the sample records stay consistent.
  await prisma.habitLog.deleteMany({ where: { habit: { userId: user.id } } })
  await prisma.goal.deleteMany({ where: { userId: user.id } })
  await prisma.habit.deleteMany({ where: { userId: user.id } })

  const habitByKey = new Map<string, { id: bigint }>()

  for (const habit of habitDefinitions) {
    const created = await prisma.habit.create({
      data: {
        userId: user.id,
        type: habit.type,
        name: habit.name,
        description: habit.description,
        schedule: habit.schedule,
        color: habit.color,
      },
    })
    habitByKey.set(habit.key, { id: created.id })
  }

  await prisma.habitLog.createMany({
    data: logDefinitions.map((log) => {
      const habit = habitByKey.get(log.habitKey)
      if (!habit) throw new Error(`Unknown seeded habit: ${log.habitKey}`)

      return {
        habitId: habit.id,
        date: log.date,
        kind: log.kind,
        action: 'add' as const,
        note: log.note,
        createdAt: logTimestamp(log.date),
      }
    }),
  })

  await prisma.goal.createMany({
    data: goalDefinitions.map((goal) => {
      const habit = habitByKey.get(goal.habitKey)
      if (!habit) throw new Error(`Unknown seeded habit: ${goal.habitKey}`)

      return {
        userId: user.id,
        habitId: habit.id,
        metric: goal.metric,
        targetValue: goal.targetValue,
        period: goal.period,
        startDate: goal.startDate,
        endDate: goal.endDate,
      }
    }),
  })

  console.log('\nSeeded login credentials')
  console.log(`  Email:    ${user.email}`)
  console.log(`  Password: ${password}`)

  console.log('\nSeeded demo habits')
  for (const habit of habitDefinitions) {
    console.log(`  - ${habit.name}: ${habit.summary}`)
  }

  console.log('\nSeeded demo goals')
  for (const goal of goalDefinitions) {
    console.log(`  - ${goal.name}: ${goal.summary}`)
  }

  console.log(
    `\nTotals: ${habitDefinitions.length} habits, ${logDefinitions.length} logs, ${goalDefinitions.length} goals.`,
  )
  console.log('Re-running the seed resets the password and replaces all demo data.\n')
}

function addLogs(habitKey: string, dates: Date[], kind: LogDefinition['kind'], note?: string) {
  for (const date of dates) {
    logDefinitions.push({ habitKey, date, kind, note })
  }
}

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

function logTimestamp(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12, 0, 0, 0),
  )
}

function previousScheduledDays(count: number, isoWeekdays: number[], includeToday = false) {
  const dates: Date[] = []
  let offset = includeToday ? 0 : 1

  while (dates.length < count) {
    const date = addDays(today, -offset)
    const jsDay = date.getUTCDay()
    const isoDay = jsDay === 0 ? 7 : jsDay

    if (isoWeekdays.includes(isoDay)) dates.push(date)
    offset += 1
  }

  return dates
}

function startOfWeek(date: Date) {
  const jsDay = date.getUTCDay()
  const daysFromMonday = jsDay === 0 ? 6 : jsDay - 1
  return addDays(date, -daysFromMonday)
}

function endOfWeek(date: Date) {
  return addDays(startOfWeek(date), 6)
}

function startOfMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1))
}

function endOfMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0))
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
