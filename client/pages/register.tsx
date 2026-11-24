import { useState, type FormEvent } from 'react'

import TextField from '../components/form/TextField'
import { registerSchema, type RegisterFieldErrors } from '../schemas/register'

export const layout = 'register'

export function getMeta() {
  return {
    title: 'Create account — Habit Shaper',
  }
}

export default function Register() {
  const [errors, setErrors] = useState<RegisterFieldErrors>({})
  const [message, setMessage] = useState('')

  function clearError(field: keyof RegisterFieldErrors) {
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
      setMessage('')
      return
    }

    setErrors({})
    setMessage('Account creation will be available once the API is connected.')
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
          className="w-full rounded-xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/25 transition hover:bg-cyan-700 focus:outline-none focus:ring-4 focus:ring-cyan-200"
        >
          Create account
        </button>
      </form>

      {message && (
        <p
          role="status"
          className="mt-5 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-center text-sm font-medium text-cyan-700"
        >
          {message}
        </p>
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
