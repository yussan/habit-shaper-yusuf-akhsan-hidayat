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

export const goalListQuerySchema = z.object({
  habitId: z.string().regex(/^\d+$/, 'Use a numeric habit id').optional(),
  status: z.enum(['active', 'achieved', 'missed']).optional(),
})

export type GoalListQuery = z.infer<typeof goalListQuerySchema>

const numericId = z
  .union([
    z.string().regex(/^\d+$/, 'Use a numeric habit id'),
    z.number().int().positive('Use a numeric habit id'),
  ])
  .transform((value) => value.toString())

const calendarDate = z.string().refine(isCalendarDate, 'Use a valid YYYY-MM-DD date')

const goalMetricSchema = z.enum(['streak_days', 'weekly_rate', 'total_days', 'max_relapses'])
const goalPeriodSchema = z.enum(['weekly', 'monthly', 'overall'])

export const createGoalSchema = z
  .object({
    habitId: numericId,
    metric: goalMetricSchema,
    targetValue: z.coerce.number().int().positive('Target must be greater than 0'),
    period: goalPeriodSchema,
    startDate: calendarDate,
    endDate: calendarDate.nullable().optional(),
  })
  .refine((data) => data.metric !== 'weekly_rate' || data.targetValue <= 100, {
    message: 'Weekly rate target cannot exceed 100',
    path: ['targetValue'],
  })
  .refine((data) => !data.endDate || data.endDate >= data.startDate, {
    message: 'endDate cannot be before startDate',
    path: ['endDate'],
  })

export type CreateGoalInput = z.infer<typeof createGoalSchema>

export const updateGoalSchema = z
  .object({
    habitId: numericId.optional(),
    metric: goalMetricSchema.optional(),
    targetValue: z.coerce.number().int().positive('Target must be greater than 0').optional(),
    period: goalPeriodSchema.optional(),
    startDate: calendarDate.optional(),
    endDate: calendarDate.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update')

export type UpdateGoalInput = z.infer<typeof updateGoalSchema>

export const goalIdParamsSchema = z.object({
  id: z.string().regex(/^\d+$/, 'Use a numeric goal id'),
})
