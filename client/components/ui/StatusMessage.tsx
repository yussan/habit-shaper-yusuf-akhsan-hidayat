import type { ReactNode } from 'react'

type StatusTone = 'loading' | 'error' | 'success' | 'info'

type StatusMessageProps = {
  tone?: StatusTone
  children: ReactNode
  onRetry?: () => void
  variant?: 'light' | 'dark'
  className?: string
}

const lightStyles: Record<StatusTone, string> = {
  loading: 'border-slate-200 bg-white text-slate-600',
  error: 'border-red-200 bg-red-50 text-red-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  info: 'border-cyan-200 bg-cyan-50 text-cyan-700',
}

const darkStyles: Record<StatusTone, string> = {
  loading: 'border-white/30 bg-white/15 text-white',
  error: 'border-red-300/60 bg-red-500/25 text-red-50',
  success: 'border-emerald-300/60 bg-emerald-500/25 text-emerald-50',
  info: 'border-white/30 bg-white/15 text-white',
}

export default function StatusMessage({
  tone = 'info',
  children,
  onRetry,
  variant = 'light',
  className = '',
}: StatusMessageProps) {
  const styles = variant === 'dark' ? darkStyles : lightStyles

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-center justify-center gap-3 rounded-lg border px-3 py-2 text-center text-sm font-medium ${styles[tone]} ${className}`.trim()}
    >
      <span>{children}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-md underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-current"
        >
          Retry
        </button>
      )}
    </div>
  )
}
