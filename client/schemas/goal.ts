import { z } from 'zod'

export const goalListQuerySchema = z.object({
  habitId: z.string().regex(/^\d+$/, 'Use a numeric habit id').optional(),
  status: z.enum(['active', 'achieved', 'missed']).optional(),
})

export type GoalListQuery = z.infer<typeof goalListQuerySchema>
