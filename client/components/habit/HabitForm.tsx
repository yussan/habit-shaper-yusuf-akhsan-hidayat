import { useState, type FormEvent, type ReactNode } from 'react'

import SelectField from '../form/SelectField'
import TextField from '../form/TextField'
import {
  scheduleToValue,
  typeLabels,
  weekdayOptions,
  type HabitType,
} from '../../data/habits'
import type { ApiFieldErrors, CreateHabitInput, PublicHabit, UpdateHabitInput } from '../../lib/api'
import { createHabitSchema, updateHabitSchema } from '../../schemas/habit'

export type HabitFormValues = CreateHabitInput | UpdateHabitInput

type HabitFormProps = {
  id?: string
  habit?: PublicHabit
  onSubmit: (values: HabitFormValues) => void | Promise<void>
  onClose?: () => void
  onChange?: () => void
  submitLabel?: string
  title?: string
  className?: string
  submitting?: boolean
  errors?: ApiFieldErrors
  children?: ReactNode
}

function firstErrors(fieldErrors: Record<string, string[] | undefined>): ApiFieldErrors {
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [field, messages?.[0]]),
  )
}

export default function HabitForm({
  id = 'add-habit-form',
  habit,
  onSubmit,
  onClose,
  onChange,
  submitLabel,
  title,
  className = '',
  submitting = false,
  errors = {},
  children,
}: HabitFormProps) {
  const [habitType, setHabitType] = useState<HabitType>(habit?.type ?? 'build')
  const [scheduleValue, setScheduleValue] = useState(
    habit ? scheduleToValue(habit.schedule) : 'daily',
  )
  const [customDays, setCustomDays] = useState<number[]>(
    habit?.schedule.kind === 'weekdays' ? habit.schedule.days : [1, 3, 5],
  )
  const [localErrors, setLocalErrors] = useState<ApiFieldErrors>({})

  const fieldErrors = { ...localErrors, ...errors }

  function clearError(field: string) {
    setLocalErrors((current) => ({ ...current, [field]: undefined }))
    onChange?.()
  }

  function toggleDay(day: number) {
    setCustomDays((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day],
    )
    clearError('schedule')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalErrors({})

    const formData = new FormData(event.currentTarget)
    const description = String(formData.get('description') ?? '').trim()
    const color = String(formData.get('color') ?? '').trim()
    const schedule =
      scheduleValue === 'daily'
        ? 'daily'
        : scheduleValue === 'weekdays'
          ? 'weekdays'
          : { kind: 'weekdays', days: customDays }

    const payload = habit
      ? { name: String(formData.get('name') ?? ''), schedule, description, color }
      : { name: String(formData.get('name') ?? ''), type: habitType, schedule, description, color }

    const parsed = habit
      ? updateHabitSchema.safeParse(payload)
      : createHabitSchema.safeParse(payload)

    if (!parsed.success) {
      setLocalErrors(firstErrors(parsed.error.flatten().fieldErrors))
      return
    }

    await onSubmit(parsed.data)
  }

  return (
    <form
      id={id}
      onSubmit={handleSubmit}
      noValidate
      className={`space-y-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm ${className}`.trim()}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900">
          {title ?? (habit ? 'Edit habit' : 'New habit')}
        </h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add habit form"
            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-200"
          >
            ×
          </button>
        )}
      </div>

      <TextField
        id="habit-name"
        name="name"
        label="Habit name"
        type="text"
        defaultValue={habit?.name}
        placeholder="e.g. Morning meditation"
        error={fieldErrors.name}
        onChange={() => clearError('name')}
      />

      <div>
        <span className="block text-sm font-medium text-slate-700">Type</span>
        <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Habit type">
          {(['build', 'break'] as const).map((option) => (
            <button
              key={option}
              type="button"
              disabled={Boolean(habit)}
              onClick={() => {
                setHabitType(option)
                clearError('type')
              }}
              aria-pressed={habitType === option}
              className={`rounded-xl border px-3 py-2 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-cyan-100 disabled:cursor-not-allowed disabled:opacity-70 ${
                habitType === option
                  ? 'border-cyan-500 bg-cyan-50 text-cyan-700'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-cyan-300'
              }`}
            >
              {typeLabels[option]}
            </button>
          ))}
        </div>
        {habit && (
          <p className="mt-1.5 text-[11px] text-slate-400">Habit type cannot be changed.</p>
        )}
        {fieldErrors.type && (
          <p role="alert" className="mt-1.5 text-[11px] font-semibold text-red-600">
            {fieldErrors.type}
          </p>
        )}
      </div>

      <SelectField
        id="habit-schedule"
        name="schedule"
        label="Schedule"
        value={scheduleValue}
        onChange={(event) => {
          setScheduleValue(event.target.value as 'daily' | 'weekdays' | 'custom')
          clearError('schedule')
        }}
      >
        <option value="daily">Every day</option>
        <option value="weekdays">Weekdays</option>
        <option value="custom">Custom days</option>
      </SelectField>

      {scheduleValue === 'custom' && (
        <fieldset>
          <legend className="text-xs font-medium text-slate-500">Choose days</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {weekdayOptions.map((day) => {
              const selected = customDays.includes(day.value)
              return (
                <label
                  key={day.value}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                    selected
                      ? 'border-cyan-500 bg-cyan-50 text-cyan-700'
                      : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={selected}
                    onChange={() => toggleDay(day.value)}
                  />
                  {day.label}
                </label>
              )
            })}
          </div>
          {fieldErrors.schedule && (
            <p role="alert" className="mt-1.5 text-[11px] font-semibold text-red-600">
              {fieldErrors.schedule}
            </p>
          )}
        </fieldset>
      )}

      <div>
        <label htmlFor="habit-description" className="block text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          id="habit-description"
          name="description"
          rows={2}
          defaultValue={habit?.description ?? ''}
          placeholder="Optional note about this habit"
          onChange={() => clearError('description')}
          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
        />
        {fieldErrors.description && (
          <p role="alert" className="mt-1.5 text-[11px] font-semibold text-red-600">
            {fieldErrors.description}
          </p>
        )}
      </div>

      <TextField
        id="habit-color"
        name="color"
        label="Color"
        type="text"
        defaultValue={habit?.color ?? ''}
        placeholder="#06b6d4"
        error={fieldErrors.color}
        onChange={() => clearError('color')}
      />

      {children}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/25 transition hover:bg-cyan-700 focus:outline-none focus:ring-4 focus:ring-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {submitting ? 'Saving…' : (submitLabel ?? (habit ? 'Save changes' : 'Add habit'))}
      </button>
    </form>
  )
}
