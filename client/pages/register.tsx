import TextField from '../components/form/TextField'

export const layout = 'register'

export function getMeta() {
  return {
    title: 'Create account — Habit Shaper',
  }
}

export default function Register() {
  return (
    <>
      <h2 className="text-center text-2xl font-bold text-slate-900">Create your account</h2>
      <p className="mt-2 text-center text-sm text-slate-500">
        Start building better habits today.
      </p>

      <form onSubmit={(event) => event.preventDefault()} className="mt-8 flex-1 space-y-5">
        <TextField
          id="name"
          name="name"
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Your name"
        />
        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
        />
        <TextField
          id="password"
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
        />
        <TextField
          id="confirm-password"
          name="confirm-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
        />

        <button
          type="submit"
          className="w-full rounded-xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/25 transition hover:bg-cyan-700 focus:outline-none focus:ring-4 focus:ring-cyan-200"
        >
          Create account
        </button>
      </form>

      <p className="mt-8 text-center text-xs text-slate-500">
        Already have an account?{' '}
        <a href="/" className="font-semibold text-cyan-700 underline-offset-4 hover:underline">
          Sign in
        </a>
      </p>
    </>
  )
}
