/**
 * Protected-layout guard.
 * Always renders {children} so Next.js instant-navigation validation works.
 * Individual pages handle their own auth checks with Suspense boundaries.
 */

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
