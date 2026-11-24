import type { ReactNode } from 'react'

import MobileShell from '../components/layout/MobileShell'

export default function Dashboard({ children }: { children?: ReactNode }) {
  return <MobileShell variant="app">{children}</MobileShell>
}
