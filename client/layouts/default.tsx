import { Suspense, type ReactNode } from "react";

export default function Default({ children }: { children?: ReactNode }) {
  return (
    <Suspense>
      <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col bg-gradient-to-b from-cyan-400 via-cyan-500 to-blue-600 px-6 py-12 shadow-2xl shadow-cyan-950/40 sm:py-16">
        {children}
      </main>
    </Suspense>
  );
}
