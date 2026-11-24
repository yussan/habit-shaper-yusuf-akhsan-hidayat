import { useEffect, useState, type ReactNode } from 'react'

import { scheduleLabel, typeLabels } from '../../data/habits'
import type { PublicHabit } from '../../lib/api'

type HabitListProps = {
  habits: PublicHabit[]
  title?: string
  headerLink?: ReactNode
  showMenu?: boolean
  onDelete?: (id: string) => void
  deletingId?: string | null
  onToggle?: (habit: PublicHabit, done: boolean) => void
  togglingId?: string | null
}

export default function HabitList({
  habits,
  title = 'All habits',
  headerLink,
  showMenu = true,
  onDelete,
  deletingId,
  onToggle,
  togglingId,
}: HabitListProps) {
  const [openMenuFor, setOpenMenuFor] = useState<string | null>(null)

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-habit-menu]')) setOpenMenuFor(null)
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
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-400">{habits.length} habits</span>
          {headerLink}
        </div>
      </div>

      {habits.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-500">
          No habits yet. Add one to get started.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {habits.map((habit) => {
            const done = habit.done ?? false
            const busy = togglingId === habit.id

            return (
              <li
                key={habit.id}
                className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`h-9 w-1.5 shrink-0 rounded-full ${
                      habit.type === 'build' ? 'bg-cyan-500' : 'bg-blue-600'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{habit.name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {typeLabels[habit.type]} · {scheduleLabel(habit.schedule)}
                    </p>
                  </div>

                  <span className="hidden shrink-0 rounded-full bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 sm:inline">
                    {typeLabels[habit.type]}
                  </span>

                  {onToggle && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onToggle(habit, !done)}
                      aria-pressed={done}
                      aria-label={`Mark ${habit.name} as ${done ? 'not done' : 'done'}`}
                      title={
                        habit.type === 'build'
                          ? done
                            ? 'Undo today’s completion'
                            : 'Log today’s completion'
                          : done
                            ? 'Mark today as not clean'
                            : 'Mark today as clean'
                      }
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${
                        done
                          ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/25 hover:bg-cyan-700 focus:ring-cyan-200'
                          : 'border border-slate-200 bg-white text-slate-500 hover:border-cyan-300 hover:text-cyan-700 focus:ring-cyan-100'
                      }`}
                    >
                      {busy ? 'Saving…' : done ? '✓ Done' : 'Done'}
                    </button>
                  )}

                  {showMenu && (
                    <div className="relative" data-habit-menu>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuFor((current) => (current === habit.id ? null : habit.id))
                        }
                        aria-label={`More options for ${habit.name}`}
                        aria-expanded={openMenuFor === habit.id}
                        aria-controls={`habit-menu-${habit.id}`}
                        className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-200"
                      >
                        <span aria-hidden="true">⋯</span>
                      </button>

                      {openMenuFor === habit.id && (
                        <div
                          id={`habit-menu-${habit.id}`}
                          className="absolute right-0 top-full z-10 mt-1 w-28 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
                        >
                          <a
                            href={`/habits/${habit.id}`}
                            onClick={() => setOpenMenuFor(null)}
                            className="block px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            Edit
                          </a>
                          {onDelete && (
                            <button
                              type="button"
                              disabled={deletingId === habit.id}
                              onClick={() => {
                                onDelete(habit.id)
                                setOpenMenuFor(null)
                              }}
                              className="block w-full px-3 py-2 text-left text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {deletingId === habit.id ? 'Deleting…' : 'Delete'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
