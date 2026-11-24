import { useState, type FormEvent } from 'react'

import TextField from '../components/form/TextField'
import StatusMessage from '../components/ui/StatusMessage'
import { api } from '../lib/api'
import { useApiMutation } from '../lib/useApi'
import { registerSchema, type RegisterFieldErrors } from '../schemas/register'

export const layout = 'register'

export function getMeta() {
  return {
    title: 'Create account — Habit Shaper',
  }
}

export default function Register() {
  const [errors, setErrors] = useState<RegisterFieldErrors>({})
  const [generalError, setGeneralError] = useState('')
  const [message, setMessage] = useState('')
  const register = useApiMutation(api.register)

  function clearError(field: keyof RegisterFieldErrors) {
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGeneralError('')
    setMessage('')

    const formData = new FormData(event.currentTarget)
    const result = registerSchema.safeParse({
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      confirmPassword: String(formData.get('confirm-password') ?? ''),
    })

    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors
      setErrors({
        name: fieldErrors.name?.[0],
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
        confirmPassword: fieldErrors.confirmPassword?.[0],
      })
      return
    }

    setErrors({})
    const response = await register.run(result.data)

    if (!response.ok) {
      if (response.error) {
        setErrors({
          name: response.error.fieldErrors.name,
          email: response.error.fieldErrors.email,
          password: response.error.fieldErrors.password,
          confirmPassword: response.error.fieldErrors.confirmPassword,
        })
        setGeneralError(
          Object.keys(response.error.fieldErrors).length > 0 ? '' : response.error.message,
        )
      }
      return
    }

    setMessage('Account created. You can sign in now.')
  }

  return (
    <>
      <h2 className="text-center text-2xl font-bold text-slate-900">Create your account</h2>
      <p className="mt-2 text-center text-sm text-slate-500">
        Start building better habits today.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 flex-1 space-y-5">
        <TextField
          id="name"
          name="name"
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Your name"
          error={errors.name}
          onChange={() => clearError('name')}
        />
        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email}
          onChange={() => clearError('email')}
        />
        <TextField
          id="password"
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          error={errors.password}
          onChange={() => clearError('password')}
        />
        <TextField
          id="confirm-password"
          name="confirm-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          error={errors.confirmPassword}
          onChange={() => clearError('confirmPassword')}
        />

        <button
          type="submit"
          disabled={register.loading}
          className="w-full rounded-xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/25 transition hover:bg-cyan-700 focus:outline-none focus:ring-4 focus:ring-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {register.loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      {generalError && (
        <StatusMessage tone="error" className="mt-5">
          {generalError}
        </StatusMessage>
      )}

      {message && (
        <div className="mt-5 space-y-3">
          <StatusMessage tone="success">{message}</StatusMessage>
          <a
            href="/"
            className="block text-center text-sm font-semibold text-cyan-700 underline-offset-4 hover:underline"
          >
            Continue to sign in
          </a>
        </div>
      )}

      <p className="mt-8 text-center text-xs text-slate-500">
        Already have an account?{' '}
        <a href="/" className="font-semibold text-cyan-700 underline-offset-4 hover:underline">
          Sign in
        </a>
      </p>
    </>
  )
}
