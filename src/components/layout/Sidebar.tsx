import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Users, Briefcase, Clock, DollarSign, CheckSquare, Users2,
  Building2, PanelLeftClose, PanelLeftOpen, LogOut, LayoutDashboard,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { supabase } from '@/supabase'
import { useAuth } from '@/context/AuthContext'

const navItems = [
  { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/clients',       icon: Users,           label: 'Clients' },
  { to: '/services',      icon: Briefcase,       label: 'Services' },
  { to: '/time-tracking', icon: Clock,           label: 'Time Tracking' },
  { to: '/fees',          icon: DollarSign,      label: 'Fees Tracker' },
  { to: '/tasks',         icon: CheckSquare,     label: 'Task Tracker' },
  { to: '/team',          icon: Users2,          label: 'Team' },
]

function Tip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="relative group/tip">
      {children}
      <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 opacity-0 group-hover/tip:opacity-100 transition-opacity duration-150">
        <div className="bg-gray-900 text-white text-xs font-medium rounded-md px-2.5 py-1.5 whitespace-nowrap shadow-xl">
          {label}
          <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-gray-900" />
        </div>
      </div>
    </div>
  )
}

export default function Sidebar({ onMobileClose }: { onMobileClose?: () => void }) {
  const [collapsed, setCollapsed] = useState(false)
  const { session } = useAuth()

  const email = session?.user.email ?? ''
  const initial = email[0]?.toUpperCase() ?? '?'

  const handleLogout = async () => {
    onMobileClose?.()
    await supabase.auth.signOut()
  }

  return (
    <aside
      className={cn(
        'flex flex-col shrink-0 bg-white border-r border-gray-200 overflow-hidden',
        'transition-[width] duration-300 ease-in-out',
        collapsed ? 'w-[60px]' : 'w-[230px]',
      )}
    >
      {/* ── Brand / logo ── */}
      <div
        className={cn(
          'h-[60px] flex items-center shrink-0 border-b border-gray-100',
          collapsed ? 'justify-center px-3' : 'gap-3 px-3',
        )}
      >
        {collapsed ? (
          /* When collapsed — expand button sits exactly where the logo was */
          <button
            onClick={() => setCollapsed(false)}
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-gray-200 bg-gray-50 text-gray-500 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-colors"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : (
          <>
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-600 shrink-0">
              <Building2 className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0 overflow-hidden flex-1">
              <p className="text-sm font-semibold text-gray-900 truncate leading-tight">
                Shah &amp; Associates
              </p>
              <p className="text-[11px] text-gray-400 leading-tight">Practice Management</p>
            </div>
            {/* Collapse button */}
            <button
              onClick={() => setCollapsed(true)}
              className="shrink-0 flex items-center justify-center w-7 h-7 rounded-md border border-gray-200 bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-700 hover:border-gray-300 transition-colors"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {navItems.map(({ to, icon: Icon, label }) => {
          const link = (
            <NavLink
              to={to}
              onClick={() => onMobileClose?.()}
              className={({ isActive }) =>
                cn(
                  'flex items-center rounded-lg text-sm font-medium transition-colors duration-150',
                  collapsed ? 'justify-center p-[11px]' : 'gap-3 px-3 py-2.5',
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 [&>svg]:text-indigo-600'
                    : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          )
          return collapsed ? (
            <Tip key={to} label={label}>{link}</Tip>
          ) : (
            <div key={to}>{link}</div>
          )
        })}
      </nav>

      {/* ── Bottom: user + sign out + expand ── */}
      <div className="p-2 border-t border-gray-100 space-y-1">

        {/* User info row */}
        {collapsed ? (
          <Tip label={email}>
            <div className="flex justify-center p-[9px]">
              <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-indigo-700 leading-none">{initial}</span>
              </div>
            </div>
          </Tip>
        ) : (
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
            <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-indigo-700 leading-none">{initial}</span>
            </div>
            <span className="text-xs font-medium text-gray-700 truncate">{email}</span>
          </div>
        )}

        {/* Sign out — solid red */}
        {collapsed ? (
          <Tip label="Sign out">
            <button
              onClick={handleLogout}
              className="w-full flex justify-center p-[11px] rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </Tip>
        ) : (
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign out</span>
          </button>
        )}

      </div>
    </aside>
  )
}
