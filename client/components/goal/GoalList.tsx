import { useEffect, useState } from 'react'

import { metricLabels, statusLabels } from '../../data/goals'
import type { GoalStatus, PublicGoal } from '../../lib/api'

type GoalListProps = {
  goals: PublicGoal[]
  onEdit: (goal: PublicGoal) => void
  onDelete: (id: string) => void
  deletingId?: string | null
}

function statusClass(status: GoalStatus) {
  if (status === 'achieved') return 'bg-cyan-50 text-cyan-700'
  if (status === 'missed') return 'bg-red-50 text-red-600'
  return 'bg-slate-100 text-slate-500'
}

export default function GoalList({
  goals,
  onEdit,
  onDelete,
  deletingId,
}: GoalListProps) {
  const [openMenuFor, setOpenMenuFor] = useState<string | null>(null)

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-goal-menu]')) setOpenMenuFor(null)
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenMenuFor(null)
    }

    document.addEventListener('click', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('click', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900">All goals</h2>
        <span className="text-xs font-medium text-slate-400">{goals.length} goals</span>
      </div>

      {goals.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-500">
          No goals yet. Add one to track your progress.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {goals.map((goal) => {
            const percent =
              goal.targetValue > 0
                ? Math.min(100, Math.round((goal.progress / goal.targetValue) * 100))
                : 0

            return (
              <li
                key={goal.id}
                className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{goal.name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">{goal.habitName}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {metricLabels[goal.metric]} · {goal.period}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(goal.status)}`}
                  >
                    {statusLabels[goal.status]}
                  </span>

                  <div className="relative" data-goal-menu>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuFor((current) => (current === goal.id ? null : goal.id))
                      }
                      aria-label={`More options for ${goal.name}`}
                      aria-expanded={openMenuFor === goal.id}
                      aria-controls={`goal-menu-${goal.id}`}
                      className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-200"
                    >
                      <span aria-hidden="true">⋯</span>
                    </button>

                    {openMenuFor === goal.id && (
                      <div
                        id={`goal-menu-${goal.id}`}
                        className="absolute right-0 top-full z-10 mt-1 w-28 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onEdit(goal)
                            setOpenMenuFor(null)
                          }}
                          className="block w-full px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === goal.id}
                          onClick={() => {
                            onDelete(goal.id)
                            setOpenMenuFor(null)
                          }}
                          className="block w-full px-3 py-2 text-left text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {deletingId === goal.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 pl-[18px]">
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-cyan-500" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-cyan-700">
                    {goal.progress} / {goal.targetValue} {metricLabels[goal.metric].toLowerCase()}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
