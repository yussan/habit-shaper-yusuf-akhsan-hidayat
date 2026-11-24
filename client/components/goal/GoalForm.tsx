import { useEffect, useState, type FormEvent } from 'react'

import SelectField from '../form/SelectField'
import TextField from '../form/TextField'
import { metricLabels, periodLabels } from '../../data/goals'
import { typeLabels } from '../../data/habits'
import type { ApiFieldErrors, GoalInput, GoalMetric, GoalPeriod, PublicGoal, PublicHabit } from '../../lib/api'
import { createGoalSchema } from '../../schemas/goal'

type GoalFormProps = {
  goal?: PublicGoal
  habits: PublicHabit[]
  onSubmit: (values: GoalInput) => void | Promise<void>
  onClose: () => void
  submitting?: boolean
  errors?: ApiFieldErrors
}

function firstErrors(fieldErrors: Record<string, string[] | undefined>): ApiFieldErrors {
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [field, messages?.[0]]),
  )
}

export default function GoalForm({
  goal,
  habits,
  onSubmit,
  onClose,
  submitting = false,
  errors = {},
}: GoalFormProps) {
  const [habitId, setHabitId] = useState(goal?.habitId ?? habits[0]?.id ?? '')
  const [localErrors, setLocalErrors] = useState<ApiFieldErrors>({})

  useEffect(() => {
    if (!habitId && habits.length > 0) setHabitId(habits[0].id)
  }, [habits, habitId])

  const fieldErrors = { ...localErrors, ...errors }

  function clearError(field: string) {
    setLocalErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalErrors({})

    const formData = new FormData(event.currentTarget)
    const endDate = String(formData.get('endDate') ?? '').trim()

    const parsed = createGoalSchema.safeParse({
      habitId,
      metric: String(formData.get('metric') ?? ''),
      targetValue: String(formData.get('targetValue') ?? ''),
      period: String(formData.get('period') ?? ''),
      startDate: String(formData.get('startDate') ?? ''),
      endDate: endDate === '' ? null : endDate,
    })

    if (!parsed.success) {
      setLocalErrors(firstErrors(parsed.error.flatten().fieldErrors))
      return
    }

    await onSubmit({
      habitId: parsed.data.habitId,
      metric: parsed.data.metric,
      targetValue: parsed.data.targetValue,
      period: parsed.data.period,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate ?? null,
    })
  }

  return (
    <form
      id="goal-form"
      onSubmit={handleSubmit}
      noValidate
      className="mt-5 space-y-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900">{goal ? 'Edit goal' : 'New goal'}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close goal form"
          className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-200"
        >
          ×
        </button>
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-700">Linked habit</span>
        <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Linked habit">
          {habits.map((habit) => (
            <button
              key={habit.id}
              type="button"
              onClick={() => {
                setHabitId(habit.id)
                clearError('habitId')
              }}
              aria-pressed={habitId === habit.id}
              className={`truncate rounded-xl border px-3 py-2 text-left text-xs font-semibold transition focus:outline-none focus:ring-4 focus:ring-cyan-100 ${
                habitId === habit.id
                  ? 'border-cyan-500 bg-cyan-50 text-cyan-700'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-cyan-300'
              }`}
            >
              {habit.name}
              <span className="mt-0.5 block text-[10px] font-medium text-slate-400">
                {typeLabels[habit.type]}
              </span>
            </button>
          ))}
        </div>
        {fieldErrors.habitId && (
          <p role="alert" className="mt-1.5 text-[11px] font-semibold text-red-600">
            {fieldErrors.habitId}
          </p>
        )}
      </div>

      <SelectField
        id="goal-metric"
        name="metric"
        label="Metric"
        defaultValue={goal?.metric}
        onChange={() => clearError('metric')}
      >
        {(Object.keys(metricLabels) as GoalMetric[]).map((metric) => (
          <option key={metric} value={metric}>
            {metricLabels[metric]}
          </option>
        ))}
      </SelectField>
      {fieldErrors.metric && (
        <p role="alert" className="-mt-3 text-[11px] font-semibold text-red-600">
          {fieldErrors.metric}
        </p>
      )}

      <TextField
        id="goal-target"
        name="targetValue"
        label="Target value"
        type="number"
        min="1"
        defaultValue={goal?.targetValue ?? 7}
        error={fieldErrors.targetValue}
        onChange={() => clearError('targetValue')}
      />

      <SelectField
        id="goal-period"
        name="period"
        label="Period"
        defaultValue={goal?.period ?? 'monthly'}
        onChange={() => clearError('period')}
      >
        {(Object.keys(periodLabels) as GoalPeriod[]).map((period) => (
          <option key={period} value={period}>
            {periodLabels[period]}
          </option>
        ))}
      </SelectField>
      {fieldErrors.period && (
        <p role="alert" className="-mt-3 text-[11px] font-semibold text-red-600">
          {fieldErrors.period}
        </p>
      )}

      <TextField
        id="goal-start-date"
        name="startDate"
        label="Start date"
        type="date"
        defaultValue={goal?.startDate}
        error={fieldErrors.startDate}
        onChange={() => clearError('startDate')}
      />

      <TextField
        id="goal-end-date"
        name="endDate"
        label="End date (optional)"
        type="date"
        defaultValue={goal?.endDate ?? ''}
        error={fieldErrors.endDate}
        onChange={() => clearError('endDate')}
      />

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/25 transition hover:bg-cyan-700 focus:outline-none focus:ring-4 focus:ring-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {submitting ? 'Saving…' : (goal ? 'Save changes' : 'Add goal')}
      </button>
    </form>
  )
}
