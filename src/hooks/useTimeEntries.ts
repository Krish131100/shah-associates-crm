import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/supabase'
import { toast } from 'sonner'

// ─── Types ────────────────────────────────────────────────────────────────────

export type TimeEntryRow = {
  id: string
  date: string
  minutes: number
  notes: string | null
  client_id: string
  service_id: string
  user_id: string
  client: { id: string; business_name: string } | null
  service: { id: string; name: string } | null
  profile: { id: string; full_name: string } | null
}

export type TimeEntryFilters = {
  client_id?: string
  service_id?: string
  date_from?: string
  date_to?: string
}

export type TimeEntryInput = {
  client_id: string
  service_id: string
  date: string
  minutes: number
  notes: string | null
}

export type ChartData = {
  perClient: { name: string; hours: number }[]
  perService: { name: string; hours: number }[]
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useTimeEntries(filters: TimeEntryFilters = {}) {
  return useQuery<TimeEntryRow[]>({
    queryKey: ['time_entries', filters],
    queryFn: async () => {
      let q = supabase
        .from('time_entries')
        .select(
          'id, date, minutes, notes, client_id, service_id, user_id, ' +
          'client:clients!client_id(id, business_name), ' +
          'service:services!service_id(id, name), ' +
          'profile:profiles!user_id(id, full_name)'
        )
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })

      if (filters.client_id) q = q.eq('client_id', filters.client_id)
      if (filters.service_id) q = q.eq('service_id', filters.service_id)
      if (filters.date_from) q = q.gte('date', filters.date_from)
      if (filters.date_to) q = q.lte('date', filters.date_to)

      const { data, error } = await q
      if (error) throw error
      return data as unknown as TimeEntryRow[]
    },
  })
}

export function useActiveClientsSimple() {
  return useQuery<{ id: string; business_name: string }[]>({
    queryKey: ['clients_simple'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('id, business_name')
        .eq('is_active', true)
        .order('business_name')
      if (error) throw error
      return data ?? []
    },
  })
}

export function useActiveServicesSimple() {
  return useQuery<{ id: string; name: string }[]>({
    queryKey: ['services_simple'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('id, name')
        .eq('is_active', true)
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })
}

export function useClientServices(client_id: string | undefined) {
  return useQuery<{ id: string; name: string }[]>({
    queryKey: ['client_services_time', client_id],
    enabled: !!client_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_services')
        .select('service:services!service_id(id, name, is_active)')
        .eq('client_id', client_id!)
      if (error) throw error
      return (data ?? [])
        .map((row: any) => row.service)
        .filter((s: any) => s?.is_active)
    },
  })
}

// ─── Chart helpers ────────────────────────────────────────────────────────────

export function useTimeChartData() {
  const dateFrom = new Date()
  dateFrom.setDate(dateFrom.getDate() - 84) // 12 weeks back
  const from = dateFrom.toISOString().split('T')[0]

  return useQuery<ChartData>({
    queryKey: ['time_chart', from],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select(
          'minutes, ' +
          'client:clients!client_id(business_name), ' +
          'service:services!service_id(name)'
        )
        .gte('date', from)

      if (error) throw error

      const clientMap: Record<string, number> = {}
      const serviceMap: Record<string, number> = {}

      for (const row of (data ?? []) as any[]) {
        const hours = row.minutes / 60
        const cName: string = row.client?.business_name ?? 'Unknown'
        const sName: string = row.service?.name ?? 'Unknown'
        clientMap[cName] = (clientMap[cName] ?? 0) + hours
        serviceMap[sName] = (serviceMap[sName] ?? 0) + hours
      }

      const perClient = Object.entries(clientMap)
        .map(([name, hours]) => ({ name, hours: +hours.toFixed(1) }))
        .sort((a, b) => b.hours - a.hours)
        .slice(0, 8)

      const perService = Object.entries(serviceMap)
        .map(([name, hours]) => ({ name, hours: +hours.toFixed(1) }))
        .sort((a, b) => b.hours - a.hours)

      return { perClient, perService }
    },
  })
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useCreateTimeEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: TimeEntryInput & { user_id: string }) => {
      const { data, error } = await supabase
        .from('time_entries')
        .insert(input)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['time_entries'] })
      qc.invalidateQueries({ queryKey: ['time_chart'] })
      toast.success('Time entry added')
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to add entry'),
  })
}

export function useUpdateTimeEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: TimeEntryInput & { id: string }) => {
      const { data, error } = await supabase
        .from('time_entries')
        .update(input)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['time_entries'] })
      qc.invalidateQueries({ queryKey: ['time_chart'] })
      toast.success('Entry updated')
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to update entry'),
  })
}

export function useDeleteTimeEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('time_entries').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['time_entries'] })
      qc.invalidateQueries({ queryKey: ['time_chart'] })
      toast.success('Entry deleted')
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to delete entry'),
  })
}
