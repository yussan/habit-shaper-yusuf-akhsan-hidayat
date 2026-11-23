import { Suspense, type ReactNode } from 'react'

export default function Default({ children }: { children?: ReactNode }) {
  return <Suspense>{children}</Suspense>
}
