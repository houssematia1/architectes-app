import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { ToastContainer } from '@/components/ui/Toast'

export function AppLayout() {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <ToastContainer />
      <main className="flex-1 pb-[calc(4rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}

// ── Clean layout without nav (login, client view) ─────────────────

export function CleanLayout() {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <ToastContainer />
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
