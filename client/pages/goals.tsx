import { useState } from 'react'

import GoalForm from '../components/goal/GoalForm'
import GoalList from '../components/goal/GoalList'
import StatusMessage from '../components/ui/StatusMessage'
import { api, type GoalInput, type PublicGoal } from '../lib/api'
import { useApiMutation, useApiQuery } from '../lib/useApi'

export const layout = 'dashboard'

export function getMeta() {
  return {
    title: 'Goals — Habit Shaper',
  }
}

export default function Goals() {
  const goals = useApiQuery('goals', (signal) => api.listGoals({}, signal))
  const habits = useApiQuery('goal-habits', (signal) =>
    api.listHabits({ page: 1, limit: 100 }, signal),
  )
  const create = useApiMutation((values: GoalInput) => api.createGoal(values))
  const update = useApiMutation((id: string, values: GoalInput) => api.updateGoal(id, values))
  const remove = useApiMutation((id: string) => api.deleteGoal(id))

  const [showForm, setShowForm] = useState(false)
  const [editingGoal, setEditingGoal] = useState<PublicGoal | null>(null)
  const [success, setSuccess] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const formMutation = editingGoal ? update : create
  const habitOptions = habits.data?.habits ?? []

  function closeForm() {
    setShowForm(false)
    setEditingGoal(null)
    create.reset()
    update.reset()
  }

  function startEdit(goal: PublicGoal) {
    setSuccess('')
    setEditingGoal(goal)
    setShowForm(true)
  }

  async function handleSubmit(values: GoalInput) {
    setSuccess('')

    const response = editingGoal
      ? await update.run(editingGoal.id, values)
      : await create.run(values)

    if (response.ok) {
      setSuccess(editingGoal ? 'Goal updated.' : 'Goal added.')
      closeForm()
      goals.reload()
    }
  }

  async function handleDelete(id: string) {
    setSuccess('')
    setDeletingId(id)
    const response = await remove.run(id)
    setDeletingId(null)

    if (response.ok) {
      setSuccess('Goal deleted.')
      goals.reload()
    }
  }

  const unauthorized = goals.error?.code === 'UNAUTHORIZED' || habits.error?.code === 'UNAUTHORIZED'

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
          disabled={habits.loading || habitOptions.length === 0}
          onClick={() => {
            if (showForm) {
              closeForm()
              return
            }
            setSuccess('')
            setEditingGoal(null)
            setShowForm(true)
          }}
          aria-expanded={showForm}
          aria-controls="goal-form"
          className="shrink-0 rounded-full bg-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-cyan-600/25 transition hover:bg-cyan-700 focus:outline-none focus:ring-4 focus:ring-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {showForm ? 'Close' : 'Add goal'}
        </button>
      </section>

      {success && (
        <StatusMessage tone="success" className="mt-5">
          {success}
        </StatusMessage>
      )}

      {formMutation.error && Object.keys(formMutation.error.fieldErrors).length === 0 && (
        <StatusMessage tone="error" className="mt-5">
          {formMutation.error.message}
        </StatusMessage>
      )}

      {remove.error && (
        <StatusMessage tone="error" className="mt-5">
          {remove.error.message}
        </StatusMessage>
      )}

      {habits.loading && (
        <StatusMessage tone="loading" className="mt-5">
          Loading your habits…
        </StatusMessage>
      )}

      {habits.error && (
        <StatusMessage tone="error" className="mt-5" onRetry={habits.reload}>
          {habits.error.message}
        </StatusMessage>
      )}

      {!habits.loading && !habits.error && habitOptions.length === 0 && (
        <StatusMessage tone="info" className="mt-5">
          Add a habit before creating a goal.
        </StatusMessage>
      )}

      {showForm && !habits.loading && habitOptions.length > 0 && (
        <GoalForm
          goal={editingGoal ?? undefined}
          habits={habitOptions}
          onClose={closeForm}
          onSubmit={handleSubmit}
          submitting={formMutation.loading}
          errors={formMutation.error?.fieldErrors}
        />
      )}

      {goals.loading && (
        <StatusMessage tone="loading" className="mt-6">
          Loading goals…
        </StatusMessage>
      )}

      {goals.error && (
        <StatusMessage tone="error" className="mt-6" onRetry={goals.reload}>
          {goals.error.code === 'UNAUTHORIZED'
            ? 'Please sign in to view your goals.'
            : goals.error.message}
        </StatusMessage>
      )}

      {goals.data && (
        <GoalList
          goals={goals.data.goals}
          onEdit={startEdit}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      )}

      {unauthorized && (
        <a
          href="/"
          className="mt-4 block text-center text-xs font-semibold text-cyan-700 underline-offset-4 hover:underline"
        >
          Go to sign in
        </a>
      )}

      <a
        href="/me"
        className="mt-8 block text-center text-xs font-medium text-slate-400 transition hover:text-cyan-700"
      >
        Back to dashboard
      </a>
    </>
  )
}
