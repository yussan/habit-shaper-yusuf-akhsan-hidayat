import { Suspense, type ReactNode } from 'react'

import LogoutButton from '../auth/LogoutButton'

type MobileShellProps = {
  children?: ReactNode
  variant?: 'auth' | 'app'
}

const variants = {
  auth: {
    body: 'bg-white',
    header: 'py-4',
  },
  app: {
    body: 'bg-slate-50',
    header: 'py-8',
  },
} as const

export default function MobileShell({ children, variant = 'auth' }: MobileShellProps) {
  const style = variants[variant]

  return (
    <Suspense>
      <main
        className={`mx-auto flex min-h-screen w-full max-w-sm flex-col shadow-2xl shadow-slate-900/10 ${style.body}`}
      >
        <header
          className={`relative bg-gradient-to-r from-cyan-400 via-cyan-500 to-blue-600 px-6 text-center shadow-md shadow-blue-900/10 ${style.header}`}
        >
          <span className="text-xl font-bold tracking-tight text-white">Habit Shaper</span>
          {variant === 'app' && <LogoutButton />}
        </header>
        <div className="flex flex-1 flex-col px-6 py-8">{children}</div>
      </main>
    </Suspense>
  )
}
