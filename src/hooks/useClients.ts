import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/supabase'
import type { Client, Profile } from '@/types'
import { toast } from 'sonner'

// ─── Derived types ────────────────────────────────────────────────────────────

export type ClientWithManager = Client & {
  account_manager: Pick<Profile, 'id' | 'full_name' | 'email'> | null
}

export type ClientServiceRow = {
  id: string
  custom_fee: number | null
  is_active: boolean
  assigned_at: string
  service: {
    id: string
    name: string
    frequency: 'monthly' | 'yearly' | 'one_time'
    default_fee: number
    is_active: boolean
  } | null
}

export type ClientDetail = Client & {
  account_manager: Pick<Profile, 'id' | 'full_name' | 'email'> | null
  client_services: ClientServiceRow[]
}

export type ClientTimeEntry = {
  id: string
  date: string
  minutes: number
  notes: string | null
  service: { id: string; name: string } | null
  profile: { id: string; full_name: string } | null
}

export type ClientInput = {
  business_name: string
  client_code: string
  contact_person: string
  account_manager_id: string | null
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useClients() {
  return useQuery<ClientWithManager[]>({
    queryKey: ['clients'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('*, account_manager:profiles!account_manager_id(id, full_name, email)')
        .order('business_name', { ascending: true })
      if (error) throw error
      return data as ClientWithManager[]
    },
  })
}

export function useClientDetail(id: string) {
  return useQuery<ClientDetail>({
    queryKey: ['clients', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select(`
          *,
          account_manager:profiles!account_manager_id(id, full_name, email),
          client_services(
            id, custom_fee, is_active, assigned_at,
            service:services!service_id(id, name, frequency, default_fee, is_active)
          )
        `)
        .eq('id', id)
        .single()
      if (error) throw error
      return data as ClientDetail
    },
  })
}

export function useClientTimeEntries(clientId: string) {
  return useQuery<ClientTimeEntry[]>({
    queryKey: ['time_entries', 'client', clientId],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select(
          'id, date, minutes, notes, service:services!service_id(id, name), profile:profiles!user_id(id, full_name)'
        )
        .eq('client_id', clientId)
        .order('date', { ascending: false })
        .limit(8)
      if (error) throw error
      return data as unknown as ClientTimeEntry[]
    },
  })
}

export function useActiveProfiles() {
  return useQuery<Pick<Profile, 'id' | 'full_name' | 'email'>[]>({
    queryKey: ['profiles', 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('is_active', true)
        .order('full_name', { ascending: true })
      if (error) throw error
      return data ?? []
    },
  })
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useCreateClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: ClientInput) => {
      const { data, error } = await supabase
        .from('clients')
        .insert({ ...input, is_active: true })
        .select()
        .single()
      if (error) throw error
      return data as Client
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] })
      toast.success('Client added successfully')
    },
    onError: (error: Error) => {
      if (error.message.includes('duplicate') || error.message.includes('unique')) {
        toast.error('Client code already exists. Please use a unique code.')
      } else {
        toast.error(error.message || 'Failed to add client')
      }
    },
  })
}

export function useUpdateClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: ClientInput & { id: string }) => {
      const { data, error } = await supabase
        .from('clients')
        .update(input)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data as Client
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['clients'] })
      qc.invalidateQueries({ queryKey: ['clients', data.id] })
      toast.success('Client updated successfully')
    },
    onError: (error: Error) => {
      if (error.message.includes('duplicate') || error.message.includes('unique')) {
        toast.error('Client code already exists. Please use a unique code.')
      } else {
        toast.error(error.message || 'Failed to update client')
      }
    },
  })
}

// ─── Summary queries for client detail ───────────────────────────────────────

export type FeeSummary = { paid: number; unpaid: number; total: number; year: number }
export type TaskSummary = { done: number; pending: number; total: number; month: number; year: number }

export function useClientFeeSummary(clientId: string) {
  const year = new Date().getFullYear()
  return useQuery<FeeSummary>({
    queryKey: ['fee_summary', clientId, year],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fee_records')
        .select('is_paid')
        .eq('client_id', clientId)
        .eq('period_year', year)
      if (error) throw error
      const paid = data?.filter((r) => r.is_paid).length ?? 0
      const total = data?.length ?? 0
      return { paid, unpaid: total - paid, total, year }
    },
  })
}

export function useClientTaskSummary(clientId: string) {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  return useQuery<TaskSummary>({
    queryKey: ['task_summary', clientId, year, month],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_records')
        .select('is_done, period_month')
        .eq('client_id', clientId)
        .eq('period_year', year)
        .eq('period_month', month)
      if (error) throw error
      const done = data?.filter((r) => r.is_done).length ?? 0
      const total = data?.length ?? 0
      return { done, pending: total - done, total, month, year }
    },
  })
}

export function useToggleClientStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('clients')
        .update({ is_active })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['clients'] })
      qc.invalidateQueries({ queryKey: ['clients', variables.id] })
      toast.success(variables.is_active ? 'Client activated' : 'Client deactivated')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update client status')
    },
  })
}
