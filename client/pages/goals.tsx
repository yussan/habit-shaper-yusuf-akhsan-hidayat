import { useState } from 'react'

import GoalForm, { type GoalFormValues } from '../components/goal/GoalForm'
import GoalList from '../components/goal/GoalList'
import { initialGoals, type Goal } from '../data/goals'

export const layout = 'dashboard'

export function getMeta() {
  return {
    title: 'Goals — Habit Shaper',
  }
}

export default function Goals() {
  const [goals, setGoals] = useState(initialGoals)
  const [showForm, setShowForm] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)

  function closeForm() {
    setShowForm(false)
    setEditingGoal(null)
  }

  function startEdit(goal: Goal) {
    setEditingGoal(goal)
    setShowForm(true)
  }

  function handleSubmit(values: GoalFormValues) {
    if (editingGoal) {
      setGoals((current) =>
        current.map((goal) =>
          goal.id === editingGoal.id
            ? {
                ...goal,
                ...values,
                status: goal.progress >= values.targetDays ? 'achieved' : 'active',
              }
            : goal,
        ),
      )
    } else {
      setGoals((current) => [
        ...current,
        {
          id: `goal-${Date.now().toString(36)}`,
          ...values,
          progress: 0,
          status: 'active',
        },
      ])
    }
    closeForm()
  }

  function deleteGoal(id: string) {
    setGoals((current) => current.filter((goal) => goal.id !== id))
  }

  return (
    <>
      <section className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">Goals</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Your goals</h1>
          <p className="mt-1 text-sm text-slate-500">Turn your habits into targets.</p>
        </div>
        <button
          type="button"
          onClick={() => (showForm ? closeForm() : setShowForm(true))}
          aria-expanded={showForm}
          aria-controls="goal-form"
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition focus:outline-none focus:ring-4 ${
            showForm
              ? 'bg-slate-200 text-slate-600 focus:ring-slate-200'
              : 'bg-cyan-600 text-white shadow-md shadow-cyan-600/25 hover:bg-cyan-700 focus:ring-cyan-200'
          }`}
        >
          {showForm ? 'Close' : 'Add goal'}
        </button>
      </section>

      {showForm && <GoalForm goal={editingGoal ?? undefined} onClose={closeForm} onSubmit={handleSubmit} />}

      <GoalList goals={goals} onEdit={startEdit} onDelete={deleteGoal} />

      <a
        href="/me"
        className="mt-8 block text-center text-xs font-medium text-slate-400 transition hover:text-cyan-700"
      >
        Back to dashboard
      </a>
    </>
  )
}
