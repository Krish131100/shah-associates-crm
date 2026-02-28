import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import {
  Users, Briefcase, Clock, TrendingUp,
  CheckCircle2, AlertCircle, CheckSquare, Users2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/context/AuthContext'
import { useTimeChartData } from '@/hooks/useTimeEntries'
import {
  useDashboardStats,
  useMonthlyHoursTrend,
  useMonthlyFeeTrend,
  useRecentActivity,
  useTopClientsByHoursThisMonth,
} from '@/hooks/useDashboard'
import { cn } from '@/lib/utils'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function fmtHours(h: number) {
  return h >= 100 ? `${Math.round(h)}h` : `${h.toFixed(1)}h`
}

function fmtAmount(n: number) {
  return `₹${n.toLocaleString('en-IN')}`
}

function fmtDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short',
  })
}

function fmtMins(m: number) {
  const h = Math.floor(m / 60)
  const min = m % 60
  if (h === 0) return `${min}m`
  if (min === 0) return `${h}h`
  return `${h}h ${min}m`
}

function nowLabel() {
  return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

// ─── Chart config ─────────────────────────────────────────────────────────────

const C_INDIGO  = '#6366f1'
const C_GREEN   = '#22c55e'
const C_RED     = '#ef4444'
const C_VIOLET  = '#8b5cf6'

// ─── Stat card ────────────────────────────────────────────────────────────────

type ColorKey = 'indigo' | 'violet' | 'amber' | 'emerald' | 'green' | 'red' | 'orange' | 'slate'

const CARD_COLORS: Record<ColorKey, { iconWrap: string; iconText: string; valueBadge: string }> = {
  indigo:  { iconWrap: 'bg-indigo-100',  iconText: 'text-indigo-600',  valueBadge: 'text-indigo-700' },
  violet:  { iconWrap: 'bg-violet-100',  iconText: 'text-violet-600',  valueBadge: 'text-violet-700' },
  amber:   { iconWrap: 'bg-amber-100',   iconText: 'text-amber-600',   valueBadge: 'text-amber-700' },
  emerald: { iconWrap: 'bg-emerald-100', iconText: 'text-emerald-600', valueBadge: 'text-emerald-700' },
  green:   { iconWrap: 'bg-green-100',   iconText: 'text-green-600',   valueBadge: 'text-green-700' },
  red:     { iconWrap: 'bg-red-100',     iconText: 'text-red-600',     valueBadge: 'text-red-700' },
  orange:  { iconWrap: 'bg-orange-100',  iconText: 'text-orange-600',  valueBadge: 'text-orange-700' },
  slate:   { iconWrap: 'bg-slate-100',   iconText: 'text-slate-600',   valueBadge: 'text-slate-700' },
}

function StatCard({
  icon: Icon,
  label,
  value,
  color = 'indigo',
  subtitle,
  progress,
}: {
  icon: LucideIcon
  label: string
  value: string | number
  color?: ColorKey
  subtitle?: string
  progress?: { done: number; total: number }
}) {
  const c = CARD_COLORS[color]
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm flex flex-col gap-3">
      <div className={cn('inline-flex items-center justify-center w-10 h-10 rounded-xl self-start', c.iconWrap)}>
        <Icon className={cn('h-5 w-5', c.iconText)} />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 leading-tight">{value}</p>
        <p className="text-sm text-gray-500 mt-0.5">{label}</p>
        {subtitle && <p className="text-[11px] text-gray-400 mt-1">{subtitle}</p>}
      </div>
      {progress && progress.total > 0 && (
        <div>
          <div className="flex justify-between text-[11px] text-gray-400 mb-1.5">
            <span>{progress.done} of {progress.total} done</span>
            <span>{Math.round((progress.done / progress.total) * 100)}%</span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                progress.done === progress.total ? 'bg-green-500' : 'bg-indigo-500',
              )}
              style={{ width: `${Math.min(100, (progress.done / progress.total) * 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Skeleton stat card ────────────────────────────────────────────────────────

function StatCardSkeleton() {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm space-y-3">
      <Skeleton className="w-10 h-10 rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="h-7 w-16" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  )
}

// ─── Chart wrapper card ────────────────────────────────────────────────────────

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

// ─── Custom tooltip ────────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2 text-xs min-w-[120px]">
      <p className="font-semibold text-gray-700 mb-1.5">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-gray-600">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: p.color }}
          />
          <span>{p.name}:</span>
          <span className="font-bold text-gray-900 ml-auto pl-2">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

// ─── Empty state ───────────────────────────────────────────────────────────────

function ChartEmpty({ message = 'No data available' }: { message?: string }) {
  return (
    <div className="flex items-center justify-center h-[220px] text-sm text-gray-400">
      {message}
    </div>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { session, profile } = useAuth()

  const firstName =
    profile?.full_name?.split(' ')[0] ??
    session?.user.email?.split('@')[0] ??
    'there'

  const { data: stats,      isLoading: statsLoading      } = useDashboardStats()
  const { data: hoursTrend, isLoading: hoursTrendLoading } = useMonthlyHoursTrend()
  const { data: feeTrend,   isLoading: feeTrendLoading   } = useMonthlyFeeTrend()
  const { data: chartData,  isLoading: chartLoading      } = useTimeChartData()
  const { data: activity,   isLoading: activityLoading   } = useRecentActivity()
  const { data: topClients, isLoading: topClientsLoading } = useTopClientsByHoursThisMonth()

  const taskTotal = (stats?.tasksDoneThisMonth ?? 0) + (stats?.tasksPendingThisMonth ?? 0)

  // Dynamic chart heights based on data length
  const clientChartH = Math.max(200, (chartData?.perClient?.length ?? 0) * 34)
  const serviceChartH = Math.max(200, (chartData?.perService?.length ?? 0) * 34)

  return (
    <div className="space-y-6">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            {getGreeting()}, {firstName}!
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Business overview &middot; {nowLabel()}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-indigo-50 text-indigo-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-indigo-100">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
          Live
        </div>
      </div>

      {/* ── KPI Row 1 ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statsLoading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard
              icon={Users}
              label="Active Clients"
              value={stats!.activeClients}
              color="indigo"
            />
            <StatCard
              icon={Briefcase}
              label="Active Services"
              value={stats!.activeServices}
              color="violet"
            />
            <StatCard
              icon={Clock}
              label="Hours This Month"
              value={fmtHours(stats!.hoursThisMonth)}
              color="amber"
              subtitle="Billed time"
            />
            <StatCard
              icon={TrendingUp}
              label="Hours This Year"
              value={fmtHours(stats!.hoursThisYear)}
              color="emerald"
            />
          </>
        )}
      </div>

      {/* ── KPI Row 2 ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statsLoading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard
              icon={CheckCircle2}
              label="Fees Paid This Year"
              value={stats!.feePaidCount}
              color="green"
              subtitle={
                stats!.feePaidAmount > 0
                  ? `${fmtAmount(stats!.feePaidAmount)} collected`
                  : 'No amounts recorded'
              }
            />
            <StatCard
              icon={AlertCircle}
              label="Outstanding Fees"
              value={stats!.feeUnpaidCount}
              color={stats!.feeUnpaidCount > 0 ? 'red' : 'green'}
              subtitle={stats!.feeUnpaidCount === 0 ? 'All fees paid!' : 'Pending payment'}
            />
            <StatCard
              icon={CheckSquare}
              label="Tasks This Month"
              value={`${stats!.tasksDoneThisMonth} done`}
              color="orange"
              subtitle={taskTotal === 0 ? 'No tasks logged yet' : `${stats!.tasksPendingThisMonth} pending`}
              progress={taskTotal > 0 ? { done: stats!.tasksDoneThisMonth, total: taskTotal } : undefined}
            />
            <StatCard
              icon={Users2}
              label="Team Members"
              value={stats!.teamMembersCount}
              color="slate"
              subtitle="Active accounts"
            />
          </>
        )}
      </div>

      {/* ── Charts Row 1 ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Monthly Hours Trend */}
        <ChartCard
          title="Monthly Hours Trend"
          subtitle="Total billed hours per month · last 6 months"
        >
          {hoursTrendLoading ? (
            <Skeleton className="h-[220px] w-full rounded-lg" />
          ) : !hoursTrend?.length ? (
            <ChartEmpty />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart
                data={hoursTrend}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="hoursGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={C_INDIGO} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={C_INDIGO} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="hours"
                  name="Hours"
                  stroke={C_INDIGO}
                  strokeWidth={2.5}
                  fill="url(#hoursGrad)"
                  dot={{ fill: C_INDIGO, r: 3.5, strokeWidth: 0 }}
                  activeDot={{ r: 5, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Fee Collection Per Month */}
        <ChartCard
          title="Fee Collection This Year"
          subtitle="Paid vs outstanding records per month"
        >
          {feeTrendLoading ? (
            <Skeleton className="h-[220px] w-full rounded-lg" />
          ) : !feeTrend?.length ? (
            <ChartEmpty message="No fee records for this year" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={feeTrend}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                barSize={14}
                barCategoryGap="35%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={7}
                  formatter={(v) => <span className="text-xs text-gray-600">{v}</span>}
                />
                <Bar dataKey="paid"   name="Paid"    fill={C_GREEN} radius={[3, 3, 0, 0]} />
                <Bar dataKey="unpaid" name="Unpaid"  fill={C_RED}   radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

      </div>

      {/* ── Charts Row 2 ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Hours by Client */}
        <ChartCard
          title="Hours by Client"
          subtitle="Last 12 weeks · top clients by billable time"
        >
          {chartLoading ? (
            <Skeleton className="h-[240px] w-full rounded-lg" />
          ) : !chartData?.perClient?.length ? (
            <ChartEmpty message="No time entries in last 12 weeks" />
          ) : (
            <ResponsiveContainer width="100%" height={clientChartH}>
              <BarChart
                layout="vertical"
                data={chartData.perClient}
                margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                barSize={13}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={112}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: string) => v.length > 16 ? v.slice(0, 14) + '…' : v}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="hours" name="Hours" fill={C_INDIGO} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Hours by Service */}
        <ChartCard
          title="Hours by Service"
          subtitle="Last 12 weeks · breakdown by service type"
        >
          {chartLoading ? (
            <Skeleton className="h-[240px] w-full rounded-lg" />
          ) : !chartData?.perService?.length ? (
            <ChartEmpty message="No time entries in last 12 weeks" />
          ) : (
            <ResponsiveContainer width="100%" height={serviceChartH}>
              <BarChart
                layout="vertical"
                data={chartData.perService}
                margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                barSize={13}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={112}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: string) => v.length > 16 ? v.slice(0, 14) + '…' : v}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="hours" name="Hours" fill={C_VIOLET} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

      </div>

      {/* ── Bottom Row ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Recent Time Entries */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 mb-4">Recent Time Entries</h3>

          {activityLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-2.5 w-1/2" />
                  </div>
                  <Skeleton className="h-3 w-10 shrink-0" />
                </div>
              ))}
            </div>
          ) : !activity?.length ? (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <Clock className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-sm">No time entries yet</p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {activity.map(entry => (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 shrink-0">
                    <Clock className="h-3.5 w-3.5 text-indigo-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{entry.client}</p>
                    <p className="text-[11px] text-gray-400 truncate">
                      {entry.service} &middot; {entry.user}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-gray-700">{fmtMins(entry.minutes)}</p>
                    <p className="text-[11px] text-gray-400">{fmtDate(entry.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Clients This Month */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 mb-4">Top Clients This Month</h3>

          {topClientsLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="w-6 h-6 rounded-full shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="flex justify-between">
                      <Skeleton className="h-3 w-2/3" />
                      <Skeleton className="h-3 w-8" />
                    </div>
                    <Skeleton className="h-1.5 w-full rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : !topClients?.length ? (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <Users className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-sm">No time tracked this month</p>
            </div>
          ) : (
            <div className="space-y-4">
              {topClients.map((client, i) => (
                <div key={client.name} className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold shrink-0 leading-none">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="text-xs font-medium text-gray-700 truncate pr-2">
                        {client.name}
                      </span>
                      <span className="text-xs font-bold text-gray-900 shrink-0">
                        {client.hours}h
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, (client.hours / topClients[0].hours) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
