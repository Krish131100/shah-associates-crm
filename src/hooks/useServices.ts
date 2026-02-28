import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/supabase'
import type { Service } from '@/types'
import { toast } from 'sonner'

// ─── Derived types ────────────────────────────────────────────────────────────

export type ServiceWithCount = Service & { client_count: number }

export type ServiceInput = {
  name: string
  description: string | null
  frequency: 'monthly' | 'yearly' | 'one_time'
  default_fee: number
}

// ─── Queries ──────────────────────────────────────────────────────────────────

// All services with active client assignment count (two parallel queries, merged in JS)
export function useServices() {
  return useQuery<ServiceWithCount[]>({
    queryKey: ['services'],
    queryFn: async () => {
      const [servicesRes, assignmentsRes] = await Promise.all([
        supabase.from('services').select('*').order('name', { ascending: true }),
        supabase.from('client_services').select('service_id').eq('is_active', true),
      ])
      if (servicesRes.error) throw servicesRes.error
      if (assignmentsRes.error) throw assignmentsRes.error

      const countMap: Record<string, number> = {}
      for (const cs of assignmentsRes.data ?? []) {
        countMap[cs.service_id] = (countMap[cs.service_id] ?? 0) + 1
      }

      return (servicesRes.data ?? []).map((s) => ({
        ...(s as Service),
        client_count: countMap[s.id] ?? 0,
      }))
    },
  })
}

// Only active services — used in dropdowns across Time Tracking, Fees, Tasks
export function useActiveServices() {
  return useQuery<Service[]>({
    queryKey: ['services', 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true })
      if (error) throw error
      return data as Service[]
    },
  })
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useCreateService() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: ServiceInput) => {
      const { data, error } = await supabase
        .from('services')
        .insert({ ...input, is_active: true })
        .select()
        .single()
      if (error) throw error
      return data as Service
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['services'] })
      toast.success('Service created successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create service')
    },
  })
}

export function useUpdateService() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: ServiceInput & { id: string }) => {
      const { data, error } = await supabase
        .from('services')
        .update(input)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data as Service
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['services'] })
      toast.success('Service updated successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update service')
    },
  })
}

export function useToggleServiceStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('services')
        .update({ is_active })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['services'] })
      toast.success(variables.is_active ? 'Service activated' : 'Service deactivated')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update service status')
    },
  })
}

// ─── Client assignment mutations ──────────────────────────────────────────────

export type AssignServiceInput = {
  client_id: string
  service_id: string
  custom_fee: number | null
}

// Assign a service to a client — handles re-activation of soft-deleted assignment
export function useAssignService() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ client_id, service_id, custom_fee }: AssignServiceInput) => {
      // Check for an existing row (could be inactive)
      const { data: existing, error: checkError } = await supabase
        .from('client_services')
        .select('id')
        .eq('client_id', client_id)
        .eq('service_id', service_id)
        .maybeSingle()
      if (checkError) throw checkError

      if (existing) {
        // Re-activate and update fee
        const { error } = await supabase
          .from('client_services')
          .update({ is_active: true, custom_fee })
          .eq('id', existing.id)
        if (error) throw error
      } else {
        // Fresh assignment
        const { error } = await supabase
          .from('client_services')
          .insert({ client_id, service_id, custom_fee, is_active: true })
        if (error) throw error
      }
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['services'] })
      qc.invalidateQueries({ queryKey: ['clients', variables.client_id] })
      toast.success('Service assigned successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to assign service')
    },
  })
}

// Assign multiple services to a client at default fee (bulk)
export function useBulkAssignServices() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      client_id,
      service_ids,
    }: {
      client_id: string
      service_ids: string[]
    }) => {
      for (const service_id of service_ids) {
        const { data: existing, error: checkError } = await supabase
          .from('client_services')
          .select('id')
          .eq('client_id', client_id)
          .eq('service_id', service_id)
          .maybeSingle()
        if (checkError) throw checkError

        if (existing) {
          const { error } = await supabase
            .from('client_services')
            .update({ is_active: true, custom_fee: null })
            .eq('id', existing.id)
          if (error) throw error
        } else {
          const { error } = await supabase
            .from('client_services')
            .insert({ client_id, service_id, custom_fee: null, is_active: true })
          if (error) throw error
        }
      }
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['services'] })
      qc.invalidateQueries({ queryKey: ['clients'] })
      qc.invalidateQueries({ queryKey: ['clients', variables.client_id] })
      const count = variables.service_ids.length
      toast.success(`${count} service${count !== 1 ? 's' : ''} assigned`)
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to assign services')
    },
  })
}

// Update the custom fee for a specific client-service assignment
export function useUpdateAssignmentFee() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      assignment_id,
      custom_fee,
    }: {
      assignment_id: string
      custom_fee: number | null
      client_id: string // for cache invalidation
    }) => {
      const { error } = await supabase
        .from('client_services')
        .update({ custom_fee })
        .eq('id', assignment_id)
      if (error) throw error
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['clients', variables.client_id] })
      toast.success('Fee updated')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update fee')
    },
  })
}

// Remove a service assignment from a client (soft delete)
export function useUnassignService() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      assignment_id,
    }: {
      assignment_id: string
      client_id: string // passed for cache invalidation only
    }) => {
      const { error } = await supabase
        .from('client_services')
        .update({ is_active: false })
        .eq('id', assignment_id)
      if (error) throw error
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['services'] })
      qc.invalidateQueries({ queryKey: ['clients', variables.client_id] })
      toast.success('Service removed from client')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to remove service')
    },
  })
}
