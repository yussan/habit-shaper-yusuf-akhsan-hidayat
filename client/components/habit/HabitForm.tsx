import { useState, type FormEvent, type ReactNode } from 'react'

import SelectField from '../form/SelectField'
import TextField from '../form/TextField'
import { getScheduleValue, type Habit, type HabitType, typeLabels } from '../../data/habits'

export type HabitFormValues = {
  name: string
  type: HabitType
  schedule: string
}

type HabitFormProps = {
  id?: string
  habit?: Habit
  onSubmit: (values: HabitFormValues) => void
  onClose?: () => void
  onChange?: () => void
  submitLabel?: string
  title?: string
  className?: string
  children?: ReactNode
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
  children,
}: HabitFormProps) {
  const [habitType, setHabitType] = useState<HabitType>(habit?.type ?? 'build')

  const scheduleValue = getScheduleValue(habit?.schedule ?? 'Daily')
  const customLabel =
    habit && scheduleValue === 'custom'
      ? habit.schedule === 'Custom days'
        ? 'Custom days'
        : habit.schedule
      : 'Custom days'

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    onSubmit({
      name: String(formData.get('name') ?? ''),
      type: habitType,
      schedule: String(formData.get('schedule') ?? 'daily'),
    })
  }

  return (
    <form
      id={id}
      onSubmit={handleSubmit}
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
        onChange={onChange}
        required
      />

      <div>
        <span className="block text-sm font-medium text-slate-700">Type</span>
        <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Habit type">
          {(['build', 'break'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setHabitType(option)
                onChange?.()
              }}
              aria-pressed={habitType === option}
              className={`rounded-xl border px-3 py-2 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-cyan-100 ${
                habitType === option
                  ? 'border-cyan-500 bg-cyan-50 text-cyan-700'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-cyan-300'
              }`}
            >
              {typeLabels[option]}
            </button>
          ))}
        </div>
      </div>

      <SelectField
        id="habit-schedule"
        name="schedule"
        label="Schedule"
        defaultValue={scheduleValue}
        onChange={onChange}
      >
        <option value="daily">Every day</option>
        <option value="weekdays">Weekdays</option>
        <option value="custom">{customLabel}</option>
      </SelectField>

      {habit && (
        <div>
          <p className="text-xs font-medium text-slate-400">Current streak</p>
          <p className="mt-1 text-sm font-semibold text-cyan-700">{habit.streak}</p>
        </div>
      )}

      {children}

      <button
        type="submit"
        className="w-full rounded-xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/25 transition hover:bg-cyan-700 focus:outline-none focus:ring-4 focus:ring-cyan-200"
      >
        {submitLabel ?? (habit ? 'Save changes' : 'Add habit')}
      </button>
    </form>
  )
}
