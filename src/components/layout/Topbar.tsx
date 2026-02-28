import { useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard':     'Dashboard',
  '/clients':       'Clients',
  '/services':      'Services',
  '/time-tracking': 'Time Tracking',
  '/fees':          'Fees Tracker',
  '/tasks':         'Task Tracker',
  '/team':          'Team',
}

export default function Topbar() {
  const { session } = useAuth()
  const { pathname } = useLocation()

  const title =
    Object.entries(PAGE_TITLES).find(
      ([path]) => pathname === path || pathname.startsWith(path + '/'),
    )?.[1] ?? 'Dashboard'

  const email = session?.user.email ?? ''
  const initial = email[0]?.toUpperCase() ?? '?'

  return (
    <header className="h-[60px] border-b border-gray-200 bg-white flex items-center justify-between px-6 shrink-0">
      <h1 className="text-sm font-semibold text-gray-900 tracking-tight">{title}</h1>

      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 shrink-0">
          <span className="text-sm font-semibold text-indigo-700 leading-none">{initial}</span>
        </div>
        <span className="text-sm text-gray-500 hidden sm:block">{email}</span>
      </div>
    </header>
  )
}
