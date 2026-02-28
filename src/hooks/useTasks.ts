import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/supabase'
import { toast } from 'sonner'

// ─── Types ────────────────────────────────────────────────────────────────────

export type TaskGridRow = {
  client_service_id: string
  client_id: string
  client_name: string
  client_code: string
  service_id: string
  service_name: string
  service_frequency: 'monthly' | 'yearly' | 'one_time'
}

export type TaskRecordCell = {
  id: string
  is_done: boolean
  completed_by: string | null
  completed_at: string | null
  notes: string | null
}

export type OTTaskRecord = TaskRecordCell & { period_year: number }

export type TasksGridData = {
  monthlyRows: TaskGridRow[]
  yearlyRows: TaskGridRow[]
  oneTimeRows: TaskGridRow[]
  records: Record<string, TaskRecordCell>       // monthly/yearly: keyed by taskRecordKey
  oneTimeRecords: Record<string, OTTaskRecord>  // one-time: keyed by otTaskKey (no year)
}

export type TaskUpsertInput = {
  existing_id: string | null
  client_id: string
  service_id: string
  period_year: number
  period_month: number | null
  is_done: boolean
  completed_by: string | null
  completed_at: string | null
  notes: string | null
}

// Key for monthly / yearly records
export function taskRecordKey(
  client_id: string,
  service_id: string,
  year: number,
  month: number | null
): string {
  return `${client_id}|${service_id}|${year}|${month ?? 'null'}`
}

// Key for one-time records (no year — mark once, ever)
export function otTaskKey(client_id: string, service_id: string): string {
  return `${client_id}|${service_id}`
}

// ─── Query ────────────────────────────────────────────────────────────────────

export function useTasksGrid(year: number) {
  return useQuery<TasksGridData>({
    queryKey: ['tasks_grid', year],
    queryFn: async () => {
      const [csResult, taskResult] = await Promise.all([
        supabase
          .from('client_services')
          .select(`
            id,
            client:clients!client_id(id, business_name, client_code, is_active),
            service:services!service_id(id, name, frequency, is_active)
          `)
          .eq('is_active', true),
        supabase
          .from('task_records')
          .select('id, client_id, service_id, period_year, period_month, is_done, completed_by, completed_at, notes')
          .eq('period_year', year),
      ])

      if (csResult.error) throw csResult.error
      if (taskResult.error) throw taskResult.error

      const allRows: TaskGridRow[] = (csResult.data ?? [])
        .filter((cs: any) => cs.client?.is_active && cs.service?.is_active)
        .map((cs: any) => ({
          client_service_id: cs.id,
          client_id: cs.client.id,
          client_name: cs.client.business_name,
          client_code: cs.client.client_code,
          service_id: cs.service.id,
          service_name: cs.service.name,
          service_frequency: cs.service.frequency as 'monthly' | 'yearly' | 'one_time',
        }))
        .sort((a: TaskGridRow, b: TaskGridRow) => {
          const c = a.client_name.localeCompare(b.client_name)
          return c !== 0 ? c : a.service_name.localeCompare(b.service_name)
        })

      const monthlyRows = allRows.filter((r) => r.service_frequency === 'monthly')
      const yearlyRows = allRows.filter((r) => r.service_frequency === 'yearly')
      const oneTimeRows = allRows.filter((r) => r.service_frequency === 'one_time')

      // Build monthly/yearly records map (year-scoped)
      const records: Record<string, TaskRecordCell> = {}
      for (const r of (taskResult.data ?? []) as any[]) {
        const key = taskRecordKey(r.client_id, r.service_id, r.period_year, r.period_month)
        records[key] = {
          id: r.id,
          is_done: r.is_done,
          completed_by: r.completed_by,
          completed_at: r.completed_at,
          notes: r.notes,
        }
      }

      // Fetch one-time records across ALL years (pick the most recent per client+service)
      const oneTimeRecords: Record<string, OTTaskRecord> = {}
      if (oneTimeRows.length > 0) {
        const otServiceIds = [...new Set(oneTimeRows.map((r) => r.service_id))]
        const { data: otData, error: otError } = await supabase
          .from('task_records')
          .select('id, client_id, service_id, period_year, period_month, is_done, completed_by, completed_at, notes')
          .in('service_id', otServiceIds)
          .is('period_month', null)
          .order('period_year', { ascending: false })
        if (otError) throw otError

        const seen = new Set<string>()
        for (const r of (otData ?? []) as any[]) {
          const k = otTaskKey(r.client_id, r.service_id)
          if (!seen.has(k)) {
            seen.add(k)
            oneTimeRecords[k] = {
              id: r.id,
              is_done: r.is_done,
              completed_by: r.completed_by,
              completed_at: r.completed_at,
              notes: r.notes,
              period_year: r.period_year,
            }
          }
        }
      }

      return { monthlyRows, yearlyRows, oneTimeRows, records, oneTimeRecords }
    },
  })
}

// ─── Mutation ─────────────────────────────────────────────────────────────────

export function useUpsertTaskRecord() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: TaskUpsertInput) => {
      const {
        existing_id,
        client_id,
        service_id,
        period_year,
        period_month,
        is_done,
        completed_by,
        completed_at,
        notes,
      } = input

      if (existing_id) {
        const { error } = await supabase
          .from('task_records')
          .update({ is_done, completed_by, completed_at, notes })
          .eq('id', existing_id)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('task_records')
          .insert({ client_id, service_id, period_year, period_month, is_done, completed_by, completed_at, notes })
        if (error) throw error
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks_grid'] })
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to update task record'),
  })
}
