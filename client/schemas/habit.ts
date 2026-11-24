import { z } from 'zod'

export const habitListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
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

const scheduleSchema = z.union([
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

export const createHabitSchema = z.object({
  name: z.string().trim().min(1, 'Habit name is required').max(120, 'Use 120 characters or fewer'),
  type: z.enum(['build', 'break']),
  schedule: scheduleSchema,
  description: z.string().trim().max(2000).nullish().transform((value) => value ?? null),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex color, e.g. #06b6d4')
    .nullish()
    .transform((value) => value ?? null),
})

export type CreateHabitInput = z.infer<typeof createHabitSchema>
