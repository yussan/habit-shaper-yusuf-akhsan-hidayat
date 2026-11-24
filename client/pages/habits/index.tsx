import { useState } from 'react'

import HabitForm from '../../components/habit/HabitForm'
import HabitList from '../../components/habit/HabitList'
import { initialHabits } from '../../data/habits'

export const layout = 'dashboard'

export function getMeta() {
  return {
    title: 'Habits — Habit Shaper',
  }
}

export default function Habits() {
  const [showForm, setShowForm] = useState(false)

  return (
    <>
      <section className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">Habits</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Your habits</h1>
          <p className="mt-1 text-sm text-slate-500">Build good ones. Break the bad ones.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((value) => !value)}
          aria-expanded={showForm}
          aria-controls="add-habit-form"
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition focus:outline-none focus:ring-4 ${
            showForm
              ? 'bg-slate-200 text-slate-600 focus:ring-slate-200'
              : 'bg-cyan-600 text-white shadow-md shadow-cyan-600/25 hover:bg-cyan-700 focus:ring-cyan-200'
          }`}
        >
          {showForm ? 'Close' : 'Add habit'}
        </button>
      </section>

      {showForm && (
        <HabitForm
          className="mt-5"
          onClose={() => setShowForm(false)}
          onSubmit={() => setShowForm(false)}
        />
      )}

      <HabitList habits={initialHabits} />

      <a
        href="/me"
        className="mt-8 block text-center text-xs font-medium text-slate-400 transition hover:text-cyan-700"
      >
        Back to dashboard
      </a>
    </>
  )
}
