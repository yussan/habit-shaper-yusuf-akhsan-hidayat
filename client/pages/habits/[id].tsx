import { useState } from 'react'
import { useParams } from 'react-router'

import HabitForm from '../../components/habit/HabitForm'
import { getHabitById } from '../../data/habits'

export const layout = 'dashboard'

export function getMeta() {
  return {
    title: 'Edit habit — Habit Shaper',
  }
}

export default function HabitDetail() {
  const { id } = useParams<{ id: string }>()
  const habit = getHabitById(id)

  const [saved, setSaved] = useState(false)

  if (!habit) {
    return (
      <>
        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">Habits</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Habit not found</h1>
          <p className="mt-1 text-sm text-slate-500">
            No habit exists with the id <code>{id}</code>.
          </p>
        </section>

        <a
          href="/habits"
          className="mt-8 block text-center text-xs font-medium text-cyan-700 transition hover:underline"
        >
          Back to habits
        </a>
      </>
    )
  }

  return (
    <>
      <section>
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">Habits</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Edit habit</h1>
        <p className="mt-1 text-sm text-slate-500">Update the details for this habit.</p>
      </section>

      <HabitForm
        id="edit-habit-form"
        className="mt-6"
        habit={habit}
        onChange={() => setSaved(false)}
        onSubmit={() => setSaved(true)}
      >
        {saved && (
          <p role="status" className="text-center text-xs font-medium text-emerald-600">
            Changes saved (demo only — nothing is persisted yet).
          </p>
        )}
      </HabitForm>

      <a
        href="/habits"
        className="mt-8 block text-center text-xs font-medium text-cyan-700 transition hover:underline"
      >
        Back to habits
      </a>
    </>
  )
}
