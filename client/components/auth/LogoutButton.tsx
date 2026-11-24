import { useEffect, useState } from 'react'

import { api } from '../../lib/api'
import { useApiMutation } from '../../lib/useApi'

export default function LogoutButton() {
  const [redirecting, setRedirecting] = useState(false)
  const logout = useApiMutation(api.logout)

  useEffect(() => {
    if (!redirecting) return

    const timer = window.setTimeout(() => window.location.assign('/'), 500)
    return () => window.clearTimeout(timer)
  }, [redirecting])

  async function handleClick() {
    const response = await logout.run()
    if (response.ok) setRedirecting(true)
  }

  return (
    <div className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={logout.loading || redirecting}
        className="rounded-full border border-white/50 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/60 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {logout.loading || redirecting ? 'Signing out…' : 'Sign out'}
      </button>
      {logout.error && (
        <p role="alert" className="max-w-[8rem] text-right text-[10px] text-red-100">
          {logout.error.message}
        </p>
      )}
    </div>
  )
}
