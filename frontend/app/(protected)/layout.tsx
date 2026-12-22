import { Header } from '@/components/Header'

/**
 * Protected-layout guard.
 * Renders a shared header + {children} so all protected pages get consistent chrome.
 */

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-third">
      <Header />
      <main className="flex-1">{children}</main>
    </div>
  )
}
