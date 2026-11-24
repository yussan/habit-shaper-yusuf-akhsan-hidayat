import HabitList from '../components/habit/HabitList'
import { initialHabits } from '../data/habits'

export const layout = 'dashboard'

export function getMeta() {
  return {
    title: 'Dashboard — Habit Shaper',
  }
}

type WeekDay = {
  label: string
  state: 'done' | 'missed' | 'future'
  height: string
}

const week: WeekDay[] = [
  { label: 'M', state: 'done', height: 'h-10' },
  { label: 'T', state: 'done', height: 'h-12' },
  { label: 'W', state: 'done', height: 'h-14' },
  { label: 'T', state: 'missed', height: 'h-6' },
  { label: 'F', state: 'done', height: 'h-12' },
  { label: 'S', state: 'done', height: 'h-10' },
  { label: 'S', state: 'future', height: 'h-6' },
]

const barClass: Record<WeekDay['state'], string> = {
  done: 'bg-gradient-to-t from-cyan-500 to-blue-500',
  missed: 'bg-slate-200',
  future: 'border border-dashed border-slate-300 bg-transparent',
}

export default function Me() {
  return (
    <>
      <section className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">Dashboard</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Here is your progress today.</p>
        </div>
        <span className="rounded-full bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-700">
          Today
        </span>
      </section>

      <section className="mt-6 grid grid-cols-3 gap-3" aria-label="Progress summary">
        <div className="rounded-2xl border border-slate-100 bg-white p-3 text-center shadow-sm">
          <p className="text-xl font-bold text-cyan-700">12</p>
          <p className="mt-1 text-[11px] font-medium leading-tight text-slate-500">Build streak</p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-white p-3 text-center shadow-sm">
          <p className="text-xl font-bold text-blue-600">4</p>
          <p className="mt-1 text-[11px] font-medium leading-tight text-slate-500">Clean streak</p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-white p-3 text-center shadow-sm">
          <p className="text-xl font-bold text-slate-900">71%</p>
          <p className="mt-1 text-[11px] font-medium leading-tight text-slate-500">Weekly rate</p>
        </div>
      </section>

      <HabitList
        habits={initialHabits}
        title="Today's habits"
        showMenu={false}
        headerLink={
          <a
            href="/habits"
            className="text-xs font-semibold text-cyan-700 transition hover:underline"
          >
            View all →
          </a>
        }
      />

      <section className="mt-7 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">This week</h2>
          <span className="text-xs text-slate-400">5/7 days · 2 missed</span>
        </div>

        <div className="mt-4 flex items-end justify-between gap-2" aria-hidden="true">
          {week.map((day, index) => (
            <div key={`${day.label}-${index}`} className="flex flex-1 flex-col items-center gap-2">
              <div className={`w-full rounded-lg ${day.height} ${barClass[day.state]}`} />
              <span className="text-[11px] font-medium text-slate-400">{day.label}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-4 text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-500" />
            Completed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-200" />
            Missed
          </span>
        </div>
      </section>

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
