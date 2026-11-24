import type { ReactNode } from 'react'

import MobileShell from '../components/layout/MobileShell'

export default function Register({ children }: { children?: ReactNode }) {
  return <MobileShell variant="auth">{children}</MobileShell>
}
