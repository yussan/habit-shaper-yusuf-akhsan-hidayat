import { useEffect, useState, type FormEvent } from 'react'

import StatusMessage from '../ui/StatusMessage'
import { api } from '../../lib/api'
import { useApiMutation } from '../../lib/useApi'
import { loginSchema, type LoginFieldErrors } from '../../schemas/login'

export default function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<LoginFieldErrors>({})
  const [generalError, setGeneralError] = useState('')
  const [message, setMessage] = useState('')
  const [redirecting, setRedirecting] = useState(false)
  const login = useApiMutation(api.login)

  useEffect(() => {
    if (!redirecting) return

    const timer = window.setTimeout(() => window.location.assign('/me'), 700)
    return () => window.clearTimeout(timer)
  }, [redirecting])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGeneralError('')
    setMessage('')

    const result = loginSchema.safeParse({ email, password })

    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors
      setErrors({
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      })
      return
    }

    setErrors({})
    const response = await login.run(result.data.email, result.data.password)

    if (!response.ok) {
      if (response.error) {
        setErrors({
          email: response.error.fieldErrors.email,
          password: response.error.fieldErrors.password,
        })
        setGeneralError(
          Object.keys(response.error.fieldErrors).length > 0 ? '' : response.error.message,
        )
      }
      return
    }

    setMessage('Signed in. Taking you to your dashboard…')
    setRedirecting(true)
  }

  const fieldBase =
    'mt-2 w-full rounded-xl border px-4 py-3 text-sm text-white outline-none backdrop-blur-sm transition focus:ring-4'
  const fieldClass = (invalid: boolean) =>
    `${fieldBase} ${
      invalid
        ? 'border-red-400/90 bg-red-500/10 placeholder:text-red-200/70 focus:border-red-300 focus:ring-red-400/30'
        : 'border-white/40 bg-white/15 placeholder:text-white/60 focus:border-white focus:bg-white/25 focus:ring-white/20'
    }`
  const errorClass =
    'mt-1.5 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700'

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-white">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            disabled={login.loading || redirecting}
            onChange={(event) => {
              setEmail(event.target.value)
              setErrors((current) => ({ ...current, email: undefined }))
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className={fieldClass(Boolean(errors.email))}
          />
          {errors.email && (
            <p id="email-error" role="alert" className={errorClass}>
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-white">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            disabled={login.loading || redirecting}
            onChange={(event) => {
              setPassword(event.target.value)
              setErrors((current) => ({ ...current, password: undefined }))
            }}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            className={fieldClass(Boolean(errors.password))}
          />
          {errors.password && (
            <p id="password-error" role="alert" className={errorClass}>
              {errors.password}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-white/90">
            <input
              type="checkbox"
              name="remember"
              disabled={login.loading || redirecting}
              className="h-4 w-4 rounded border-white/50 bg-white/20 text-cyan-700 accent-cyan-700 focus:ring-white/40"
            />
            Remember me
          </label>
          {/* TODO: next version */}
          {/* <a href="#forgot" className="text-sm font-medium text-white underline-offset-4 hover:underline">
            Forgot password?
          </a> */}
        </div>

        <button
          type="submit"
          disabled={login.loading || redirecting}
          className="w-full rounded-xl bg-white px-4 py-3 text-sm font-semibold text-cyan-700 shadow-lg shadow-blue-900/20 transition hover:bg-cyan-50 focus:outline-none focus:ring-4 focus:ring-white/40 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {login.loading || redirecting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      {generalError && (
        <StatusMessage tone="error" variant="dark" className="mt-5">
          {generalError}
        </StatusMessage>
      )}

      {message && (
        <StatusMessage tone="success" variant="dark" className="mt-5">
          {message}
        </StatusMessage>
      )}

      <p className="mt-8 text-center text-xs text-white/70">
        Don&apos;t have an account?{' '}
        <a href="/register" className="font-semibold text-white underline-offset-4 hover:underline">
          Sign up
        </a>
      </p>
    </div>
  )
}
