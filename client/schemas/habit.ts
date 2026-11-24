import { z } from 'zod'

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

const calendarDate = z.string().refine(isCalendarDate, 'Use a valid YYYY-MM-DD date')

export const habitListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  date: calendarDate.optional(),
})

export type HabitListQuery = z.infer<typeof habitListQuerySchema>

export type HabitSchedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] }

const weekdayNumbers = z
  .array(z.number().int().min(1).max(7))
  .min(1, 'Select at least one day')
  .max(7)
  .refine((days) => new Set(days).size === days.length, 'Days must be unique')

export const scheduleSchema = z.union([
  z
    .object({ kind: z.literal('daily') })
    .transform((): HabitSchedule => ({ kind: 'daily' })),
  z
    .object({ kind: z.literal('weekdays'), days: weekdayNumbers })
    .transform(({ days }): HabitSchedule => ({ kind: 'weekdays', days })),
  z.literal('daily').transform((): HabitSchedule => ({ kind: 'daily' })),
  z
    .literal('weekdays')
    .transform((): HabitSchedule => ({ kind: 'weekdays', days: [1, 2, 3, 4, 5] })),
])

const nameField = z
  .string()
  .trim()
  .min(1, 'Habit name is required')
  .max(120, 'Use 120 characters or fewer')

const colorField = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex color, e.g. #06b6d4')

export const createHabitSchema = z.object({
  name: nameField,
  type: z.enum(['build', 'break']),
  schedule: scheduleSchema,
  description: z.string().trim().max(2000).nullish().transform((value) => value ?? null),
  color: colorField.nullish().transform((value) => value ?? null),
})

export type CreateHabitInput = z.infer<typeof createHabitSchema>

export const updateHabitSchema = z
  .object({
    name: nameField.optional(),
    schedule: scheduleSchema.optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    color: colorField.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update')

export type UpdateHabitInput = z.infer<typeof updateHabitSchema>

export const habitIdParamsSchema = z.object({
  id: z.string().regex(/^\d+$/, 'Use a numeric habit id'),
})

export type HabitIdParams = z.infer<typeof habitIdParamsSchema>

export const checkInBodySchema = z.object({
  date: calendarDate.optional(),
})

export type CheckInBody = z.infer<typeof checkInBodySchema>

export const relapseBodySchema = z.object({
  date: calendarDate.optional(),
  note: z.string().trim().max(500).nullish(),
})

export type RelapseBody = z.infer<typeof relapseBodySchema>
