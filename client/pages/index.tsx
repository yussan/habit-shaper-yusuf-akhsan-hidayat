import LoginForm from '../components/form/LoginForm'

export function getMeta() {
  return {
    title: 'Sign in — Habit Shaper',
  }
}

export default function Index() {
  return (
    <>
      <div className="flex flex-1 flex-col items-center justify-center text-center mt-[-30px]">
        <h1 className="text-3xl font-bold tracking-tight text-white">Habit Shaper</h1>
        <p className="mt-3 max-w-[15rem] text-sm leading-relaxed text-cyan-50">
          Welcome back. Build better habits, one day at a time.
        </p>
      </div>

      <LoginForm />
    </>
  )
}
