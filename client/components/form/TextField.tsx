import type { InputHTMLAttributes } from 'react'

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'name'> & {
  id: string
  name: string
  label: string
  error?: string
}

const fieldBase =
  'mt-2 w-full rounded-xl border px-4 py-3 text-sm text-slate-900 outline-none transition focus:ring-4'

function fieldClass(invalid: boolean) {
  return `${fieldBase} ${
    invalid
      ? 'border-red-400/90 bg-red-500/10 placeholder:text-red-300 focus:border-red-300 focus:ring-red-400/30'
      : 'border-slate-200 bg-slate-50 placeholder:text-slate-400 focus:border-cyan-500 focus:bg-white focus:ring-cyan-100'
  }`
}

export default function TextField({
  id,
  name,
  label,
  error,
  className = '',
  ...inputProps
}: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${fieldClass(Boolean(error))} ${className}`.trim()}
        {...inputProps}
      />
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  )
}
