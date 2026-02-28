import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu, Building2 } from 'lucide-react'
import Sidebar from './Sidebar'
import { cn } from '@/lib/utils'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard':     'Dashboard',
  '/clients':       'Clients',
  '/services':      'Services',
  '/time-tracking': 'Time Tracking',
  '/fees':          'Fees Tracker',
  '/tasks':         'Task Tracker',
  '/team':          'Team',
}

export default function PageShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()

  const title =
    Object.entries(PAGE_TITLES).find(
      ([path]) => pathname === path || pathname.startsWith(path + '/'),
    )?.[1] ?? 'Dashboard'

  return (
    <div className="flex h-screen bg-background overflow-hidden">

      {/* ── Mobile backdrop ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Sidebar — fixed overlay on mobile, static on desktop ── */}
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex',
          'transition-transform duration-300 ease-in-out',
          'md:relative md:z-auto md:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <Sidebar onMobileClose={() => setMobileOpen(false)} />
      </div>

      {/* ── Main content area ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Mobile topbar (hidden on md+) */}
        <header className="md:hidden h-[56px] bg-white border-b border-gray-200 flex items-center px-4 gap-3 shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="flex items-center justify-center w-9 h-9 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="flex items-center justify-center w-6 h-6 rounded-md bg-indigo-600 shrink-0">
              <Building2 className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-gray-900 truncate">{title}</span>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-3 md:p-6 bg-gray-50">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
