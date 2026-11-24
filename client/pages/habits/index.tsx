import { useEffect, useState } from 'react'

import HabitForm, { type HabitFormValues } from '../../components/habit/HabitForm'
import HabitList from '../../components/habit/HabitList'
import StatusMessage from '../../components/ui/StatusMessage'
import { api, type CreateHabitInput, type PublicHabit } from '../../lib/api'
import { useApiMutation, useApiQuery } from '../../lib/useApi'

export const layout = 'dashboard'

export function getMeta() {
  return {
    title: 'Habits — Habit Shaper',
  }
}

const PAGE_SIZE = 5

export default function Habits() {
  const [showForm, setShowForm] = useState(false)
  const [page, setPage] = useState(1)
  const [habits, setHabits] = useState<PublicHabit[]>([])
  const [success, setSuccess] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const list = useApiQuery(`habits-${page}`, (signal) =>
    api.listHabits({ page, limit: PAGE_SIZE }, signal),
  )
  const create = useApiMutation((values: CreateHabitInput) => api.createHabit(values))
  const remove = useApiMutation((id: string) => api.deleteHabit(id))
  const toggle = useApiMutation(async (habit: PublicHabit, nextDone: boolean): Promise<unknown> => {
    const date = list.data?.date

    if (habit.type === 'build') {
      return nextDone ? api.checkIn(habit.id, date) : api.undoCheckIn(habit.id, date)
    }

    return nextDone ? api.undoRelapse(habit.id, date) : api.relapse(habit.id, date)
  })

  useEffect(() => {
    // `list.data` still holds the previous page for one render after `page` changes.
    if (!list.data || list.data.page !== page) return

    const nextHabits = list.data.habits
    setHabits((current) => (page === 1 ? nextHabits : [...current, ...nextHabits]))
  }, [list.data, page])

  function refresh() {
    setPage(1)
    setHabits([])
    list.reload()
  }

  async function handleCreate(values: HabitFormValues) {
    setSuccess('')
    const response = await create.run(values as CreateHabitInput)

    if (response.ok) {
      setSuccess('Habit added.')
      setShowForm(false)
      create.reset()
      refresh()
    }
  }

  async function handleDelete(id: string) {
    setSuccess('')
    setDeletingId(id)
    const response = await remove.run(id)
    setDeletingId(null)

    if (response.ok) {
      setSuccess('Habit archived.')
      refresh()
    }
  }

  async function handleToggle(habit: PublicHabit, nextDone: boolean) {
    setSuccess('')
    setTogglingId(habit.id)
    const response = await toggle.run(habit, nextDone)
    setTogglingId(null)

    if (response.ok) {
      setHabits((current) =>
        current.map((item) => (item.id === habit.id ? { ...item, done: nextDone } : item)),
      )
      setSuccess(`${habit.name} marked ${nextDone ? 'done' : 'not done'}.`)
      toggle.reset()
    }
  }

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
          onClick={() => {
            setShowForm((value) => !value)
            create.reset()
            setSuccess('')
          }}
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
          onClose={() => {
            setShowForm(false)
            create.reset()
          }}
          onSubmit={handleCreate}
          submitting={create.loading}
          errors={create.error?.fieldErrors}
        />
      )}

      {success && (
        <StatusMessage tone="success" className="mt-5">
          {success}
        </StatusMessage>
      )}

      {create.error && Object.keys(create.error.fieldErrors).length === 0 && (
        <StatusMessage tone="error" className="mt-5">
          {create.error.message}
        </StatusMessage>
      )}

      {remove.error && (
        <StatusMessage tone="error" className="mt-5">
          {remove.error.message}
        </StatusMessage>
      )}

      {toggle.error && (
        <StatusMessage tone="error" className="mt-5">
          {toggle.error.message}
        </StatusMessage>
      )}

      {list.loading && habits.length === 0 && (
        <StatusMessage tone="loading" className="mt-6">
          Loading habits…
        </StatusMessage>
      )}

      {list.error && (
        <StatusMessage tone="error" className="mt-6" onRetry={list.reload}>
          {list.error.code === 'UNAUTHORIZED' ? 'Please sign in to view your habits.' : list.error.message}
        </StatusMessage>
      )}

      {!list.loading && !list.error && (
        <HabitList
          habits={habits}
          onDelete={handleDelete}
          deletingId={deletingId}
          onToggle={handleToggle}
          togglingId={togglingId}
        />
      )}

      {list.loading && habits.length > 0 && (
        <StatusMessage tone="loading" className="mt-4">
          Loading more habits…
        </StatusMessage>
      )}

      {list.data?.hasMore && !list.loading && (
        <button
          type="button"
          onClick={() => setPage((value) => value + 1)}
          className="mt-4 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-cyan-700 transition hover:border-cyan-300 hover:bg-cyan-50 focus:outline-none focus:ring-4 focus:ring-cyan-100"
        >
          Load more
        </button>
      )}

      {list.error?.code === 'UNAUTHORIZED' && (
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
