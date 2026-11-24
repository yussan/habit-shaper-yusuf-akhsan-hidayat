import { useState } from 'react'
import { useParams } from 'react-router'

import HabitForm, { type HabitFormValues } from '../../components/habit/HabitForm'
import StatusMessage from '../../components/ui/StatusMessage'
import { api, type UpdateHabitInput } from '../../lib/api'
import { useApiMutation, useApiQuery } from '../../lib/useApi'

export const layout = 'dashboard'

export function getMeta() {
  return {
    title: 'Edit habit — Habit Shaper',
  }
}

export default function HabitDetail() {
  const { id } = useParams<{ id: string }>()
  const validId = Boolean(id && /^\d+$/.test(id))
  const [saved, setSaved] = useState(false)

  const detail = useApiQuery(
    validId ? `habit-${id}` : 'habit-invalid-id',
    (signal) => api.getHabit(id as string, signal),
    validId,
  )
  const update = useApiMutation((values: UpdateHabitInput) =>
    api.updateHabit(id as string, values),
  )

  if (!validId) {
    return (
      <>
        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">Habits</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Invalid habit id</h1>
          <p className="mt-1 text-sm text-slate-500">
            The id <code>{id}</code> is not a valid habit id.
          </p>
        </section>

        <a
          href="/habits"
          className="mt-8 block text-center text-xs font-semibold text-cyan-700 transition hover:underline"
        >
          Back to habits
        </a>
      </>
    )
  }

  if (detail.loading) {
    return (
      <StatusMessage tone="loading" className="mt-8">
        Loading habit…
      </StatusMessage>
    )
  }

  if (detail.error) {
    return (
      <>
        <StatusMessage tone="error" className="mt-8" onRetry={detail.reload}>
          {detail.error.code === 'UNAUTHORIZED'
            ? 'Please sign in to edit this habit.'
            : detail.error.code === 'NOT_FOUND'
              ? 'This habit was not found or has been archived.'
              : detail.error.message}
        </StatusMessage>
        {detail.error.code === 'UNAUTHORIZED' && (
          <a
            href="/"
            className="mt-4 block text-center text-xs font-semibold text-cyan-700 underline-offset-4 hover:underline"
          >
            Go to sign in
          </a>
        )}
      </>
    )
  }

  if (!detail.data) return null

  async function handleSubmit(values: HabitFormValues) {
    setSaved(false)
    const response = await update.run(values as UpdateHabitInput)
    if (response.ok) setSaved(true)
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
        habit={detail.data.habit}
        onChange={() => {
          setSaved(false)
          update.reset()
        }}
        onSubmit={handleSubmit}
        submitting={update.loading}
        errors={update.error?.fieldErrors}
      >
        {saved && (
          <p role="status" className="text-center text-xs font-medium text-emerald-600">
            Changes saved.
          </p>
        )}
        {update.error && Object.keys(update.error.fieldErrors).length === 0 && (
          <p role="alert" className="text-center text-xs font-medium text-red-600">
            {update.error.message}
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
