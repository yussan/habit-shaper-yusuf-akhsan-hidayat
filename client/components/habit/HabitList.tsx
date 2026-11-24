import { useEffect, useState, type ReactNode } from 'react'

import { type Habit, typeLabels } from '../../data/habits'

function statusLabel(habit: Habit) {
  if (!habit.done) return 'Pending'
  return habit.type === 'build' ? 'Done' : 'Clean'
}

type HabitListProps = {
  habits: Habit[]
  title?: string
  headerLink?: ReactNode
  showMenu?: boolean
}

export default function HabitList({
  habits: initialHabits,
  title = 'All habits',
  headerLink,
  showMenu = true,
}: HabitListProps) {
  const [habits, setHabits] = useState(initialHabits)
  const [openMenuFor, setOpenMenuFor] = useState<string | null>(null)

  const doneCount = habits.filter((habit) => habit.done).length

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

  function toggleDone(id: string) {
    setHabits((current) =>
      current.map((habit) =>
        habit.id === id ? { ...habit, done: !habit.done } : habit,
      ),
    )
    setOpenMenuFor(null)
  }

  function deleteHabit(id: string) {
    setHabits((current) => current.filter((habit) => habit.id !== id))
    setOpenMenuFor(null)
  }

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-400">
            {doneCount} of {habits.length} done
          </span>
          {headerLink}
        </div>
      </div>

      <ul className="mt-3 space-y-2">
        {habits.map((habit) => (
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
                  {typeLabels[habit.type]} · {habit.schedule}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    habit.done ? 'bg-cyan-50 text-cyan-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {statusLabel(habit)}
                </span>
                <button
                  type="button"
                  onClick={() => toggleDone(habit.id)}
                  aria-pressed={habit.done}
                  aria-label={`${habit.done ? 'Undo' : 'Mark done'} for ${habit.name}`}
                  title={habit.done ? 'Undo' : 'Mark done'}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] leading-none transition focus:outline-none focus:ring-2 focus:ring-cyan-200 ${
                    habit.done
                      ? 'bg-white text-slate-500 ring-1 ring-slate-300 hover:bg-slate-50'
                      : 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/20 hover:bg-cyan-700'
                  }`}
                >
                  <span aria-hidden="true">{habit.done ? '↺' : '✓'}</span>
                </button>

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
                        <button
                          type="button"
                          onClick={() => deleteHabit(habit.id)}
                          className="block w-full px-3 py-2 text-left text-xs font-medium text-red-600 transition hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <p className="mt-2 pl-[18px] text-xs font-medium text-cyan-700">{habit.streak}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
