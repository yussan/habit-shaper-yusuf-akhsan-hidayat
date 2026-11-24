import { useState, type FormEvent } from 'react'

import TextField from '../form/TextField'
import { initialHabits, typeLabels } from '../../data/habits'
import type { Goal } from '../../data/goals'

export type GoalFormValues = {
  name: string
  habitId: string
  targetDays: number
}

type GoalFormProps = {
  goal?: Goal
  onSubmit: (values: GoalFormValues) => void
  onClose: () => void
}

export default function GoalForm({ goal, onSubmit, onClose }: GoalFormProps) {
  const [habitId, setHabitId] = useState(goal?.habitId ?? initialHabits[0].id)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    onSubmit({
      name: String(formData.get('name') ?? ''),
      habitId,
      targetDays: Number(formData.get('targetDays') ?? 1),
    })
  }

  return (
    <form
      id="goal-form"
      onSubmit={handleSubmit}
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

      <TextField
        id="goal-name"
        name="name"
        label="Goal name"
        type="text"
        defaultValue={goal?.name}
        placeholder="e.g. Meditate 20 days"
        required
      />

      <div>
        <span className="block text-sm font-medium text-slate-700">Linked habit</span>
        <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Linked habit">
          {initialHabits.map((habit) => (
            <button
              key={habit.id}
              type="button"
              onClick={() => setHabitId(habit.id)}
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
      </div>

      <TextField
        id="goal-target"
        name="targetDays"
        label="Target days"
        type="number"
        min="1"
        defaultValue={goal?.targetDays ?? 7}
        required
      />

      <button
        type="submit"
        className="w-full rounded-xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/25 transition hover:bg-cyan-700 focus:outline-none focus:ring-4 focus:ring-cyan-200"
      >
        {goal ? 'Save changes' : 'Add goal'}
      </button>
    </form>
  )
}
