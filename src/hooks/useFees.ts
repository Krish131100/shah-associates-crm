import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/supabase'
import { toast } from 'sonner'

// ─── Types ────────────────────────────────────────────────────────────────────

export type FeeGridRow = {
  client_service_id: string
  client_id: string
  client_name: string
  client_code: string
  service_id: string
  service_name: string
  service_frequency: 'monthly' | 'yearly' | 'one_time'
  effective_fee: number
}

export type FeeRecordCell = {
  id: string
  is_paid: boolean
  amount: number | null
  paid_date: string | null
  notes: string | null
}

// One-time records carry their period_year so we know which record to update
export type OTRecord = FeeRecordCell & { period_year: number }

export type FeesGridData = {
  monthlyRows: FeeGridRow[]
  yearlyRows: FeeGridRow[]
  oneTimeRows: FeeGridRow[]
  records: Record<string, FeeRecordCell>        // monthly/yearly: keyed by recordKey
  oneTimeRecords: Record<string, OTRecord>      // one-time: keyed by otKey (no year)
}

export type FeeUpsertInput = {
  existing_id: string | null
  client_id: string
  service_id: string
  period_year: number
  period_month: number | null
  is_paid: boolean
  amount: number | null
  paid_date: string | null
  notes: string | null
}

// Key for monthly / yearly records
export function recordKey(
  client_id: string,
  service_id: string,
  year: number,
  month: number | null
): string {
  return `${client_id}|${service_id}|${year}|${month ?? 'null'}`
}

// Key for one-time records (no year — just mark once, ever)
export function otKey(client_id: string, service_id: string): string {
  return `${client_id}|${service_id}`
}

// ─── Query ────────────────────────────────────────────────────────────────────

export function useFeesGrid(year: number) {
  return useQuery<FeesGridData>({
    queryKey: ['fees_grid', year],
    queryFn: async () => {
      // Fetch client_services and monthly/yearly records in parallel
      const [csResult, feeResult] = await Promise.all([
        supabase
          .from('client_services')
          .select(`
            id,
            custom_fee,
            client:clients!client_id(id, business_name, client_code, is_active),
            service:services!service_id(id, name, frequency, default_fee, is_active)
          `)
          .eq('is_active', true),
        supabase
          .from('fee_records')
          .select('id, client_id, service_id, period_year, period_month, is_paid, amount, paid_date, notes')
          .eq('period_year', year),
      ])

      if (csResult.error) throw csResult.error
      if (feeResult.error) throw feeResult.error

      const allRows: FeeGridRow[] = (csResult.data ?? [])
        .filter((cs: any) => cs.client?.is_active && cs.service?.is_active)
        .map((cs: any) => ({
          client_service_id: cs.id,
          client_id: cs.client.id,
          client_name: cs.client.business_name,
          client_code: cs.client.client_code,
          service_id: cs.service.id,
          service_name: cs.service.name,
          service_frequency: cs.service.frequency as 'monthly' | 'yearly' | 'one_time',
          effective_fee: cs.custom_fee ?? cs.service.default_fee,
        }))
        .sort((a: FeeGridRow, b: FeeGridRow) => {
          const c = a.client_name.localeCompare(b.client_name)
          return c !== 0 ? c : a.service_name.localeCompare(b.service_name)
        })

      const monthlyRows = allRows.filter((r) => r.service_frequency === 'monthly')
      const yearlyRows = allRows.filter((r) => r.service_frequency === 'yearly')
      const oneTimeRows = allRows.filter((r) => r.service_frequency === 'one_time')

      // Build monthly/yearly records map (year-scoped)
      const records: Record<string, FeeRecordCell> = {}
      for (const r of (feeResult.data ?? []) as any[]) {
        const key = recordKey(r.client_id, r.service_id, r.period_year, r.period_month)
        records[key] = {
          id: r.id,
          is_paid: r.is_paid,
          amount: r.amount,
          paid_date: r.paid_date,
          notes: r.notes,
        }
      }

      // Fetch one-time records across ALL years (pick the most recent per client+service)
      const oneTimeRecords: Record<string, OTRecord> = {}
      if (oneTimeRows.length > 0) {
        const otServiceIds = [...new Set(oneTimeRows.map((r) => r.service_id))]
        const { data: otData, error: otError } = await supabase
          .from('fee_records')
          .select('id, client_id, service_id, period_year, period_month, is_paid, amount, paid_date, notes')
          .in('service_id', otServiceIds)
          .is('period_month', null)
          .order('period_year', { ascending: false })
        if (otError) throw otError

        const seen = new Set<string>()
        for (const r of (otData ?? []) as any[]) {
          const k = otKey(r.client_id, r.service_id)
          if (!seen.has(k)) {
            seen.add(k)
            oneTimeRecords[k] = {
              id: r.id,
              is_paid: r.is_paid,
              amount: r.amount,
              paid_date: r.paid_date,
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

export function useUpsertFeeRecord() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: FeeUpsertInput) => {
      const {
        existing_id,
        client_id,
        service_id,
        period_year,
        period_month,
        is_paid,
        amount,
        paid_date,
        notes,
      } = input

      if (existing_id) {
        const { error } = await supabase
          .from('fee_records')
          .update({ is_paid, amount, paid_date, notes })
          .eq('id', existing_id)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('fee_records')
          .insert({ client_id, service_id, period_year, period_month, is_paid, amount, paid_date, notes })
        if (error) throw error
      }
    },
    onSuccess: () => {
      // Invalidate all fees_grid queries (one-time records are not year-scoped)
      qc.invalidateQueries({ queryKey: ['fees_grid'] })
      qc.invalidateQueries({ queryKey: ['fee_summary'] })
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to update fee record'),
  })
}

// ─── Client fee summary (used on Time Tracking page for cross-reference) ──────

export function useClientFeeSummary(client_id: string | undefined) {
  return useQuery<{ collected: number; unpaidCount: number }>({
    queryKey: ['fee_summary', client_id],
    enabled: !!client_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fee_records')
        .select('is_paid, amount')
        .eq('client_id', client_id!)
      if (error) throw error
      const rows = (data ?? []) as { is_paid: boolean; amount: number | null }[]
      const collected = rows
        .filter((r) => r.is_paid && r.amount != null)
        .reduce((s, r) => s + (r.amount ?? 0), 0)
      const unpaidCount = rows.filter((r) => !r.is_paid).length
      return { collected, unpaidCount }
    },
  })
}
