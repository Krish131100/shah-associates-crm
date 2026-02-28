import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/supabase'

// ─── Types ────────────────────────────────────────────────────────────────────

export type DashboardStats = {
  activeClients: number
  activeServices: number
  hoursThisMonth: number
  hoursThisYear: number
  feePaidCount: number
  feeUnpaidCount: number
  feePaidAmount: number
  tasksDoneThisMonth: number
  tasksPendingThisMonth: number
  teamMembersCount: number
}

export type MonthlyTrendPoint = {
  month: string
  hours: number
}

export type MonthlyFeeTrendPoint = {
  month: string
  paid: number
  unpaid: number
}

export type RecentEntry = {
  id: string
  date: string
  minutes: number
  client: string
  service: string
  user: string
}

export type TopClient = {
  name: string
  hours: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function monthLabel(year: number, month: number) {
  return `${MN[month - 1]} '${String(year).slice(2)}`
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useDashboardStats() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`
  const yearStart = `${year}-01-01`

  return useQuery<DashboardStats>({
    queryKey: ['dashboard_stats', year, month],
    queryFn: async () => {
      const [
        clientsRes,
        servicesRes,
        hoursMonthRes,
        hoursYearRes,
        feesRes,
        tasksRes,
        teamRes,
      ] = await Promise.all([
        supabase.from('clients').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('services').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('time_entries').select('minutes').gte('date', monthStart),
        supabase.from('time_entries').select('minutes').gte('date', yearStart),
        supabase.from('fee_records').select('is_paid, amount').eq('period_year', year),
        supabase.from('task_records').select('is_done').eq('period_year', year).eq('period_month', month),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('is_active', true),
      ])

      const hoursThisMonth =
        ((hoursMonthRes.data ?? []) as { minutes: number }[])
          .reduce((s, r) => s + (r.minutes ?? 0), 0) / 60

      const hoursThisYear =
        ((hoursYearRes.data ?? []) as { minutes: number }[])
          .reduce((s, r) => s + (r.minutes ?? 0), 0) / 60

      const fees = (feesRes.data ?? []) as { is_paid: boolean; amount: number | null }[]
      const feePaidCount   = fees.filter(f => f.is_paid).length
      const feeUnpaidCount = fees.filter(f => !f.is_paid).length
      const feePaidAmount  = fees
        .filter(f => f.is_paid)
        .reduce((s, f) => s + (f.amount ?? 0), 0)

      const tasks = (tasksRes.data ?? []) as { is_done: boolean }[]
      const tasksDoneThisMonth    = tasks.filter(t => t.is_done).length
      const tasksPendingThisMonth = tasks.filter(t => !t.is_done).length

      return {
        activeClients:         clientsRes.count ?? 0,
        activeServices:        servicesRes.count ?? 0,
        hoursThisMonth:        +hoursThisMonth.toFixed(1),
        hoursThisYear:         +hoursThisYear.toFixed(1),
        feePaidCount,
        feeUnpaidCount,
        feePaidAmount:         +feePaidAmount.toFixed(0),
        tasksDoneThisMonth,
        tasksPendingThisMonth,
        teamMembersCount:      teamRes.count ?? 0,
      }
    },
  })
}

export function useMonthlyHoursTrend() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() - 5, 1)
  const dateFrom = start.toISOString().split('T')[0]

  return useQuery<MonthlyTrendPoint[]>({
    queryKey: ['dashboard_hours_trend', dateFrom],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select('date, minutes')
        .gte('date', dateFrom)
      if (error) throw error

      const map: Record<string, number> = {}
      for (const row of (data ?? []) as { date: string; minutes: number }[]) {
        const d = new Date(row.date + 'T00:00:00')
        const key = `${d.getFullYear()}-${d.getMonth() + 1}`
        map[key] = (map[key] ?? 0) + (row.minutes ?? 0)
      }

      const result: MonthlyTrendPoint[] = []
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const y = d.getFullYear()
        const m = d.getMonth() + 1
        result.push({
          month: monthLabel(y, m),
          hours: +((map[`${y}-${m}`] ?? 0) / 60).toFixed(1),
        })
      }
      return result
    },
  })
}

export function useMonthlyFeeTrend() {
  const now = new Date()
  const year = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  return useQuery<MonthlyFeeTrendPoint[]>({
    queryKey: ['dashboard_fee_trend', year, currentMonth],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fee_records')
        .select('period_month, is_paid')
        .eq('period_year', year)
        .not('period_month', 'is', null)
      if (error) throw error

      const rows = (data ?? []) as { period_month: number; is_paid: boolean }[]
      const result: MonthlyFeeTrendPoint[] = []
      for (let m = 1; m <= currentMonth; m++) {
        const monthRows = rows.filter(r => r.period_month === m)
        result.push({
          month: MN[m - 1],
          paid:   monthRows.filter(r => r.is_paid).length,
          unpaid: monthRows.filter(r => !r.is_paid).length,
        })
      }
      return result
    },
  })
}

export function useRecentActivity() {
  return useQuery<RecentEntry[]>({
    queryKey: ['dashboard_recent_activity'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select(
          'id, date, minutes, ' +
          'client:clients!client_id(business_name), ' +
          'service:services!service_id(name), ' +
          'profile:profiles!user_id(full_name)'
        )
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(8)
      if (error) throw error
      return (data ?? []).map((r: any) => ({
        id:      r.id,
        date:    r.date,
        minutes: r.minutes,
        client:  r.client?.business_name ?? '—',
        service: r.service?.name ?? '—',
        user:    r.profile?.full_name ?? '—',
      }))
    },
  })
}

export function useTopClientsByHoursThisMonth() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`

  return useQuery<TopClient[]>({
    queryKey: ['dashboard_top_clients', year, month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select('minutes, client:clients!client_id(business_name)')
        .gte('date', monthStart)
      if (error) throw error

      const map: Record<string, number> = {}
      for (const row of (data ?? []) as any[]) {
        const name = row.client?.business_name ?? 'Unknown'
        map[name] = (map[name] ?? 0) + (row.minutes ?? 0)
      }
      return Object.entries(map)
        .map(([name, mins]) => ({ name, hours: +(mins / 60).toFixed(1) }))
        .sort((a, b) => b.hours - a.hours)
        .slice(0, 6)
    },
  })
}
