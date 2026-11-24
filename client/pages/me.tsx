import { useState } from 'react'

import HabitList from '../components/habit/HabitList'
import StatusMessage from '../components/ui/StatusMessage'
import { api, type DashboardDayState, type PublicHabit } from '../lib/api'
import { useApiMutation, useApiQuery } from '../lib/useApi'

export const layout = 'dashboard'

export function getMeta() {
  return {
    title: 'Dashboard — Habit Shaper',
  }
}

const barClass: Record<DashboardDayState, string> = {
  done: 'bg-gradient-to-t from-cyan-500 to-blue-500',
  partial: 'bg-gradient-to-t from-cyan-300 to-cyan-500',
  missed: 'bg-slate-200',
  future: 'border border-dashed border-slate-300 bg-transparent',
  idle: 'bg-slate-100',
}

export default function Me() {
  const dashboard = useApiQuery('dashboard', (signal) => api.getDashboard(undefined, signal))
  const habits = useApiQuery('dashboard-habits', (signal) =>
    api.listHabits({ page: 1, limit: 3 }, signal),
  )
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [toggleMessage, setToggleMessage] = useState('')
  const toggle = useApiMutation(async (habit: PublicHabit, nextDone: boolean): Promise<unknown> => {
    const date = dashboard.data?.date

    if (habit.type === 'build') {
      return nextDone ? api.checkIn(habit.id, date) : api.undoCheckIn(habit.id, date)
    }

    return nextDone ? api.undoRelapse(habit.id, date) : api.relapse(habit.id, date)
  })

  async function handleToggle(habit: PublicHabit, nextDone: boolean) {
    setToggleMessage('')
    setTogglingId(habit.id)
    const response = await toggle.run(habit, nextDone)
    setTogglingId(null)

    if (response.ok) {
      setToggleMessage(`${habit.name} marked ${nextDone ? 'done' : 'not done'}.`)
      toggle.reset()
      dashboard.reload()
      habits.reload()
    }
  }

  const week = dashboard.data?.week
  const summary = dashboard.data?.summary

  return (
    <>
      <section className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">Dashboard</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Here is your progress today.</p>
        </div>
        <span className="rounded-full bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-700">
          {dashboard.data?.date ?? 'Today'}
        </span>
      </section>

      {dashboard.loading && (
        <StatusMessage tone="loading" className="mt-6">
          Loading dashboard…
        </StatusMessage>
      )}

      {dashboard.error && (
        <StatusMessage tone="error" className="mt-6" onRetry={dashboard.reload}>
          {dashboard.error.code === 'UNAUTHORIZED'
            ? 'Please sign in to see your dashboard.'
            : dashboard.error.message}
        </StatusMessage>
      )}

      {dashboard.error?.code === 'UNAUTHORIZED' && (
        <a
          href="/"
          className="mt-4 block text-center text-xs font-semibold text-cyan-700 underline-offset-4 hover:underline"
        >
          Go to sign in
        </a>
      )}

      {summary && (
        <section className="mt-6 grid grid-cols-3 gap-3" aria-label="Progress summary">
          <div className="rounded-2xl border border-slate-100 bg-white p-3 text-center shadow-sm">
            <p className="text-xl font-bold text-cyan-700">{summary.buildStreak}</p>
            <p className="mt-1 text-[11px] font-medium leading-tight text-slate-500">
              Build streak
            </p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-white p-3 text-center shadow-sm">
            <p className="text-xl font-bold text-blue-600">{summary.cleanStreak}</p>
            <p className="mt-1 text-[11px] font-medium leading-tight text-slate-500">
              Clean streak
            </p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-white p-3 text-center shadow-sm">
            <p className="text-xl font-bold text-slate-900">{summary.weeklyRate}%</p>
            <p className="mt-1 text-[11px] font-medium leading-tight text-slate-500">
              Weekly rate
            </p>
          </div>
        </section>
      )}

      {habits.loading && (
        <StatusMessage tone="loading" className="mt-6">
          Loading today&apos;s habits…
        </StatusMessage>
      )}

      {habits.error && (
        <StatusMessage tone="error" className="mt-6" onRetry={habits.reload}>
          {habits.error.message}
        </StatusMessage>
      )}

      {toggleMessage && (
        <StatusMessage tone="success" className="mt-5">
          {toggleMessage}
        </StatusMessage>
      )}

      {toggle.error && (
        <StatusMessage tone="error" className="mt-5">
          {toggle.error.message}
        </StatusMessage>
      )}

      {habits.data && (
        <HabitList
          habits={habits.data.habits}
          title="Today's habits"
          showMenu={false}
          onToggle={handleToggle}
          togglingId={togglingId}
          headerLink={
            <a
              href="/habits"
              className="text-xs font-semibold text-cyan-700 transition hover:underline"
            >
              View all →
            </a>
          }
        />
      )}

      {week && (
        <section className="mt-7 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">This week</h2>
            <span className="text-xs text-slate-400">
              {week.completedDays + week.partialDays}/7 days · {week.missedDays} missed
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {week.from} → {week.to}
          </p>

          <div className="mt-4 flex items-end justify-between gap-2" aria-hidden="true">
            {week.days.map((day) => (
              <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-16 w-full items-end">
                  <div
                    className={`w-full rounded-lg ${barClass[day.state]}`}
                    style={{ height: `${Math.max(12, Math.min(100, day.rate))}%` }}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-400">{day.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-cyan-500" />
              Completed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-200" />
              Missed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full border border-dashed border-slate-300" />
              Upcoming
            </span>
          </div>
        </section>
      )}

      <a
        href="/goals"
        className="mt-6 block text-center text-xs font-semibold text-cyan-700 transition hover:underline"
      >
        Manage goals →
      </a>

      <a
        href="/"
        className="mt-4 block text-center text-xs font-medium text-slate-400 transition hover:text-cyan-700"
      >
        Back to sign in
      </a>
    </>
  )
}
