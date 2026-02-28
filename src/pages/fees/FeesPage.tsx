import { useState, useMemo, useEffect } from 'react'
import { toast } from 'sonner'
import {
  useFeesGrid,
  useUpsertFeeRecord,
  recordKey,
  otKey,
  type FeeGridRow,
  type FeeRecordCell,
  type OTRecord,
} from '@/hooks/useFees'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckCircle,
  XCircle,
  DollarSign,
  AlertCircle,
  X,
} from 'lucide-react'

// ─── Constants ────────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]
const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const todayStr = new Date().toISOString().split('T')[0]
const PAGE_SIZE = 5

type GridColumn = { key: string; label: string; month: number | null }

const MONTHLY_COLS: GridColumn[] = MONTHS.map((m) => ({
  key: `m${m}`,
  label: MONTH_NAMES[m - 1],
  month: m,
}))

// ─── Types ────────────────────────────────────────────────────────────────────

type SelectedCell = {
  row: FeeGridRow
  year: number
  month: number | null
  record: FeeRecordCell | null
}

type ClientGroup = {
  client_id: string
  client_name: string
  client_code: string
  rows: FeeGridRow[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n)
}

function formatDate(d: string): string {
  return new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function groupByClient(rows: FeeGridRow[]): ClientGroup[] {
  const order: string[] = []
  const map: Record<string, ClientGroup> = {}
  for (const row of rows) {
    if (!map[row.client_id]) {
      order.push(row.client_id)
      map[row.client_id] = {
        client_id: row.client_id,
        client_name: row.client_name,
        client_code: row.client_code,
        rows: [],
      }
    }
    map[row.client_id].rows.push(row)
  }
  return order.map((id) => map[id])
}

function clientCount(rows: FeeGridRow[]): number {
  return new Set(rows.map((r) => r.client_id)).size
}

// ─── Fee cell ─────────────────────────────────────────────────────────────────

function FeeCell({ record, onClick }: { record: FeeRecordCell | null; onClick: () => void }) {
  if (!record) {
    return (
      <button
        onClick={onClick}
        className="w-full min-h-[32px] flex items-center justify-center text-gray-200 hover:bg-indigo-50 hover:text-indigo-400 rounded transition-colors text-xs"
        title="Click to set payment status"
      >
        —
      </button>
    )
  }
  if (record.is_paid) {
    return (
      <button
        onClick={onClick}
        className="w-full min-h-[32px] flex items-center justify-center hover:opacity-75 transition-opacity"
        title={record.amount != null ? fmtCurrency(record.amount) : 'Paid'}
      >
        <span className="px-1.5 py-0.5 bg-green-50 text-green-700 border border-green-200 rounded text-xs font-medium leading-tight">
          Paid
        </span>
      </button>
    )
  }
  return (
    <button
      onClick={onClick}
      className="w-full min-h-[32px] flex items-center justify-center hover:opacity-75 transition-opacity"
      title="Unpaid"
    >
      <span className="px-1.5 py-0.5 bg-red-50 text-red-600 border border-red-200 rounded text-xs font-medium leading-tight">
        Unpaid
      </span>
    </button>
  )
}

// ─── Pagination bar ───────────────────────────────────────────────────────────

function PaginationBar({
  page,
  totalGroups,
  onChange,
}: {
  page: number
  totalGroups: number
  onChange: (p: number) => void
}) {
  const totalPages = Math.ceil(totalGroups / PAGE_SIZE)
  if (totalPages <= 1) return null
  const start = page * PAGE_SIZE + 1
  const end = Math.min((page + 1) * PAGE_SIZE, totalGroups)

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t text-sm bg-gray-50/40">
      <span className="text-muted-foreground text-xs">
        Showing clients {start}–{end} of {totalGroups}
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs"
          onClick={() => onChange(page - 1)}
          disabled={page === 0}
        >
          <ChevronLeft className="h-3 w-3" />
          Prev
        </Button>
        <span className="text-xs text-muted-foreground px-1">
          {page + 1} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages - 1}
        >
          Next
          <ChevronRight className="h-3 w-3" />
        </Button>
      </div>
    </div>
  )
}

// ─── Section card (collapsible) ───────────────────────────────────────────────

function SectionCard({
  title,
  subtitle,
  badge,
  open,
  onToggle,
  children,
}: {
  title: string
  subtitle: string
  badge: number
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50/60 transition-colors"
        onClick={onToggle}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <p className="text-base font-semibold text-gray-900">{title}</p>
            <span className="shrink-0 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">
              {badge} client{badge !== 1 ? 's' : ''}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
        <ChevronDown
          className={`shrink-0 ml-4 h-4 w-4 text-muted-foreground transition-transform duration-200 ${
            open ? 'rotate-0' : '-rotate-90'
          }`}
        />
      </button>
      {open && <div className="border-t">{children}</div>}
    </div>
  )
}

// ─── Monthly / Yearly paginated grid ─────────────────────────────────────────

interface PaginatedGridProps {
  rows: FeeGridRow[]
  records: Record<string, FeeRecordCell>
  year: number
  columns: GridColumn[]
  feeLabel?: string
  page: number
  onPageChange: (p: number) => void
  onCellClick: (cell: SelectedCell) => void
  loading: boolean
  emptyMessage: string
}

function PaginatedGrid({
  rows,
  records,
  year,
  columns,
  feeLabel = '',
  page,
  onPageChange,
  onCellClick,
  loading,
  emptyMessage,
}: PaginatedGridProps) {
  const allGroups = useMemo(() => groupByClient(rows), [rows])
  const pagedGroups = allGroups.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  if (loading) {
    return (
      <div className="p-4">
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">{emptyMessage}</div>
    )
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-separate border-spacing-0">
          <thead>
            <tr>
              {/* Col 1: Client — sticky at left-0 */}
              <th className="sticky left-0 z-20 bg-gray-50 border-b border-r px-4 py-2.5 text-left font-medium text-muted-foreground w-[150px] min-w-[150px] whitespace-nowrap">
                Client
              </th>
              {/* Col 2: Service — sticky at left-[150px] */}
              <th className="sticky left-[150px] z-10 bg-gray-50 border-b border-r px-4 py-2.5 text-left font-medium text-muted-foreground w-[170px] min-w-[170px] whitespace-nowrap">
                Service
              </th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="border-b px-1 py-2.5 text-center font-medium text-muted-foreground min-w-[60px] whitespace-nowrap text-xs"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pagedGroups.flatMap((group, gi) =>
              group.rows.map((row, rowIdx) => {
                const isLastInGroup = rowIdx === group.rows.length - 1
                const isLastGroup = gi === pagedGroups.length - 1
                // Stronger bottom border between client groups, nothing after the last group
                const cellBorder = isLastInGroup
                  ? isLastGroup
                    ? ''
                    : 'border-b-2'
                  : 'border-b'

                return (
                  <tr key={row.client_service_id} className="hover:bg-indigo-50/20">
                    {/* Client cell — rowspan covers all services for this client */}
                    {rowIdx === 0 && (
                      <td
                        rowSpan={group.rows.length}
                        className={`sticky left-0 z-20 bg-white border-r px-4 py-3 align-top w-[150px] min-w-[150px] ${
                          isLastGroup ? '' : 'border-b-2'
                        }`}
                      >
                        <p className="text-sm font-bold text-gray-900 leading-tight">
                          {group.client_name}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{group.client_code}</p>
                        <p className="text-[11px] text-muted-foreground mt-2">
                          {group.rows.length}{' '}
                          {group.rows.length === 1 ? 'service' : 'services'}
                        </p>
                      </td>
                    )}
                    {/* Service cell */}
                    <td
                      className={`sticky left-[150px] z-10 bg-white border-r px-4 py-2.5 w-[170px] min-w-[170px] ${cellBorder}`}
                    >
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {row.service_name}
                      </p>
                      {row.effective_fee > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {fmtCurrency(row.effective_fee)}{feeLabel}
                        </p>
                      )}
                    </td>
                    {/* Month / year cells */}
                    {columns.map((col) => {
                      const key = recordKey(row.client_id, row.service_id, year, col.month)
                      const record = records[key] ?? null
                      return (
                        <td key={col.key} className={`p-1 text-center ${cellBorder}`}>
                          <FeeCell
                            record={record}
                            onClick={() =>
                              onCellClick({ row, year, month: col.month, record })
                            }
                          />
                        </td>
                      )
                    })}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      <PaginationBar page={page} totalGroups={allGroups.length} onChange={onPageChange} />
    </>
  )
}

// ─── One-time services table ──────────────────────────────────────────────────

interface OneTimeTableProps {
  rows: FeeGridRow[]
  oneTimeRecords: Record<string, OTRecord>
  page: number
  onPageChange: (p: number) => void
  onCellClick: (cell: SelectedCell) => void
  loading: boolean
  emptyMessage: string
  currentYear: number
}

function OneTimeTable({
  rows,
  oneTimeRecords,
  page,
  onPageChange,
  onCellClick,
  loading,
  emptyMessage,
  currentYear,
}: OneTimeTableProps) {
  const allGroups = useMemo(() => groupByClient(rows), [rows])
  const pagedGroups = allGroups.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  if (loading) {
    return (
      <div className="p-4">
        <Skeleton className="h-28 w-full" />
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">{emptyMessage}</div>
    )
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="sticky left-0 z-20 bg-gray-50 border-b border-r px-4 py-2.5 text-left font-medium text-muted-foreground w-[160px] min-w-[160px] whitespace-nowrap">
                Client
              </th>
              <th className="sticky left-[160px] z-10 bg-gray-50 border-b border-r px-4 py-2.5 text-left font-medium text-muted-foreground w-[190px] min-w-[190px] whitespace-nowrap">
                Service
              </th>
              <th className="border-b px-4 py-2.5 text-center font-medium text-muted-foreground min-w-[90px] whitespace-nowrap text-xs">
                Status
              </th>
              <th className="border-b px-4 py-2.5 text-right font-medium text-muted-foreground min-w-[110px] whitespace-nowrap text-xs">
                Amount
              </th>
              <th className="border-b px-4 py-2.5 text-left font-medium text-muted-foreground min-w-[120px] whitespace-nowrap text-xs">
                Paid Date
              </th>
            </tr>
          </thead>
          <tbody>
            {pagedGroups.flatMap((group, gi) =>
              group.rows.map((row, rowIdx) => {
                const isLastInGroup = rowIdx === group.rows.length - 1
                const isLastGroup = gi === pagedGroups.length - 1
                const cellBorder = isLastInGroup
                  ? isLastGroup
                    ? ''
                    : 'border-b-2'
                  : 'border-b'

                const otRecord = oneTimeRecords[otKey(row.client_id, row.service_id)] ?? null

                return (
                  <tr key={row.client_service_id} className="hover:bg-indigo-50/20">
                    {rowIdx === 0 && (
                      <td
                        rowSpan={group.rows.length}
                        className={`sticky left-0 z-20 bg-white border-r px-4 py-3 align-top w-[160px] min-w-[160px] ${
                          isLastGroup ? '' : 'border-b-2'
                        }`}
                      >
                        <p className="text-sm font-bold text-gray-900 leading-tight">
                          {group.client_name}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{group.client_code}</p>
                      </td>
                    )}
                    <td
                      className={`sticky left-[160px] z-10 bg-white border-r px-4 py-2.5 w-[190px] min-w-[190px] ${cellBorder}`}
                    >
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {row.service_name}
                      </p>
                      {row.effective_fee > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {fmtCurrency(row.effective_fee)}
                        </p>
                      )}
                    </td>
                    <td className={`p-1 text-center ${cellBorder}`}>
                      <FeeCell
                        record={otRecord}
                        onClick={() =>
                          onCellClick({
                            row,
                            year: otRecord?.period_year ?? currentYear,
                            month: null,
                            record: otRecord,
                          })
                        }
                      />
                    </td>
                    <td className={`px-4 py-2.5 text-sm text-right ${cellBorder}`}>
                      {otRecord?.is_paid && otRecord.amount != null ? (
                        <span className="font-semibold text-gray-800">
                          {fmtCurrency(otRecord.amount)}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className={`px-4 py-2.5 text-sm text-gray-500 ${cellBorder}`}>
                      {otRecord?.is_paid && otRecord.paid_date ? (
                        formatDate(otRecord.paid_date)
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      <PaginationBar page={page} totalGroups={allGroups.length} onChange={onPageChange} />
    </>
  )
}

// ─── Summary bar ──────────────────────────────────────────────────────────────

function SummaryBar({
  recordsList,
}: {
  recordsList: FeeRecordCell[]
}) {
  const paid = recordsList.filter((r) => r.is_paid).length
  const unpaid = recordsList.filter((r) => !r.is_paid).length
  const collected = recordsList
    .filter((r) => r.is_paid && r.amount != null)
    .reduce((s, r) => s + (r.amount ?? 0), 0)
  const outstanding = recordsList
    .filter((r) => !r.is_paid && r.amount != null)
    .reduce((s, r) => s + (r.amount ?? 0), 0)
  const hasCollected = recordsList.some((r) => r.is_paid && r.amount != null)
  const hasOutstanding = recordsList.some((r) => !r.is_paid && r.amount != null)

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
        <CheckCircle className="h-5 w-5 text-green-500 shrink-0" />
        <div>
          <p className="text-2xl font-semibold text-gray-900">{paid}</p>
          <p className="text-xs text-muted-foreground">Paid records</p>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
        <XCircle className="h-5 w-5 text-red-400 shrink-0" />
        <div>
          <p className="text-2xl font-semibold text-gray-900">{unpaid}</p>
          <p className="text-xs text-muted-foreground">Unpaid records</p>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
        <DollarSign className="h-5 w-5 text-indigo-500 shrink-0" />
        <div>
          <p className="text-2xl font-semibold text-gray-900">
            {hasCollected ? fmtCurrency(collected) : '—'}
          </p>
          <p className="text-xs text-muted-foreground">Collected</p>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
        <AlertCircle className="h-5 w-5 text-orange-400 shrink-0" />
        <div>
          <p className="text-2xl font-semibold text-gray-900">
            {hasOutstanding ? fmtCurrency(outstanding) : '—'}
          </p>
          <p className="text-xs text-muted-foreground">Outstanding</p>
        </div>
      </div>
    </div>
  )
}

// ─── Cell dialog ──────────────────────────────────────────────────────────────

interface CellDialogProps {
  cell: SelectedCell | null
  onClose: () => void
}

function CellDialog({ cell, onClose }: CellDialogProps) {
  const upsert = useUpsertFeeRecord()
  const [isPaid, setIsPaid] = useState(false)
  const [amount, setAmount] = useState('')
  const [paidDate, setPaidDate] = useState(todayStr)
  const [notes, setNotes] = useState('')

  // Sync form state when the selected cell changes
  const [lastCell, setLastCell] = useState<SelectedCell | null>(null)
  if (cell !== lastCell) {
    setLastCell(cell)
    if (cell) {
      setIsPaid(cell.record?.is_paid ?? false)
      const prefill = cell.record?.amount ?? cell.row.effective_fee
      setAmount(prefill > 0 ? prefill.toString() : '')
      setPaidDate(cell.record?.paid_date ?? todayStr)
      setNotes(cell.record?.notes ?? '')
    }
  }

  // All hooks above this guard
  if (!cell) return null

  const { row, year, month, record } = cell
  const isOneTime = row.service_frequency === 'one_time'
  const periodLabel = isOneTime
    ? 'One-time service'
    : month !== null
    ? `${MONTH_NAMES[month - 1]} ${year}`
    : String(year)

  function handleSave() {
    const parsed = parseFloat(amount)
    if (!amount || isNaN(parsed) || parsed < 0) {
      toast.error('Please enter a valid amount')
      return
    }
    upsert.mutate(
      {
        existing_id: record?.id ?? null,
        client_id: row.client_id,
        service_id: row.service_id,
        period_year: year,
        period_month: month,
        is_paid: isPaid,
        amount: parsed,
        paid_date: isPaid && paidDate ? paidDate : null,
        notes: notes.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success(isPaid ? 'Marked as paid' : 'Marked as unpaid')
          onClose()
        },
      }
    )
  }

  return (
    <Dialog open={!!cell} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base leading-snug">{row.client_name}</DialogTitle>
          <p className="text-sm text-muted-foreground">
            {row.service_name} &middot; {periodLabel}
          </p>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Paid / Unpaid toggle */}
          <div className="flex gap-2">
            <Button
              variant={isPaid ? 'default' : 'outline'}
              size="sm"
              className={
                isPaid
                  ? 'flex-1 bg-green-600 hover:bg-green-700 text-white'
                  : 'flex-1 text-muted-foreground hover:text-gray-700'
              }
              onClick={() => setIsPaid(true)}
            >
              <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
              Paid
            </Button>
            <Button
              variant={!isPaid ? 'default' : 'outline'}
              size="sm"
              className={
                !isPaid
                  ? 'flex-1 bg-red-500 hover:bg-red-600 text-white'
                  : 'flex-1 text-muted-foreground hover:text-gray-700'
              }
              onClick={() => setIsPaid(false)}
            >
              <XCircle className="h-3.5 w-3.5 mr-1.5" />
              Unpaid
            </Button>
          </div>

          {/* Amount — pre-filled from effective fee, required */}
          <div className="space-y-1.5">
            <Label>Amount</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                $
              </span>
              <Input
                type="number"
                min="0"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-7"
              />
            </div>
          </div>

          {/* Paid date — only shown when marking paid */}
          {isPaid && (
            <div className="space-y-1.5">
              <Label>Paid Date</Label>
              <Input
                type="date"
                value={paidDate}
                max={todayStr}
                onChange={(e) => setPaidDate(e.target.value)}
              />
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <Label>
              Notes <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Textarea
              rows={2}
              placeholder="e.g. Cheque no. 12345"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
            onClick={handleSave}
            disabled={upsert.isPending}
          >
            {upsert.isPending ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FeesPage() {
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null)

  // Filters
  const [filterClientId, setFilterClientId] = useState('')
  const [filterServiceId, setFilterServiceId] = useState('')

  // Collapsible sections (all open by default)
  const [oneTimeOpen, setOneTimeOpen] = useState(false)
  const [monthlyOpen, setMonthlyOpen] = useState(true)
  const [yearlyOpen, setYearlyOpen] = useState(true)

  // Pagination per section
  const [oneTimePage, setOneTimePage] = useState(0)
  const [monthlyPage, setMonthlyPage] = useState(0)
  const [yearlyPage, setYearlyPage] = useState(0)

  const { data, isLoading } = useFeesGrid(year)

  const monthlyRows = data?.monthlyRows ?? []
  const yearlyRows = data?.yearlyRows ?? []
  const oneTimeRows = data?.oneTimeRows ?? []
  const records = data?.records ?? {}
  const oneTimeRecords = data?.oneTimeRecords ?? {}

  // Unique clients for filter dropdown
  const allClients = useMemo(() => {
    const seen = new Set<string>()
    const result: { id: string; name: string }[] = []
    for (const row of [...monthlyRows, ...yearlyRows, ...oneTimeRows]) {
      if (!seen.has(row.client_id)) {
        seen.add(row.client_id)
        result.push({ id: row.client_id, name: row.client_name })
      }
    }
    return result.sort((a, b) => a.name.localeCompare(b.name))
  }, [monthlyRows, yearlyRows, oneTimeRows])

  // Unique services for filter dropdown
  const allServices = useMemo(() => {
    const seen = new Set<string>()
    const result: { id: string; name: string }[] = []
    for (const row of [...monthlyRows, ...yearlyRows, ...oneTimeRows]) {
      if (!seen.has(row.service_id)) {
        seen.add(row.service_id)
        result.push({ id: row.service_id, name: row.service_name })
      }
    }
    return result.sort((a, b) => a.name.localeCompare(b.name))
  }, [monthlyRows, yearlyRows, oneTimeRows])

  function applyFilter(rows: FeeGridRow[]): FeeGridRow[] {
    return rows.filter((row) => {
      const matchClient = !filterClientId || row.client_id === filterClientId
      const matchService = !filterServiceId || row.service_id === filterServiceId
      return matchClient && matchService
    })
  }

  const filteredMonthly = applyFilter(monthlyRows)
  const filteredYearly = applyFilter(yearlyRows)
  const filteredOneTime = applyFilter(oneTimeRows)

  // Flat list of fee records for the currently visible rows — drives the summary bar
  const filteredRecordsList = useMemo<FeeRecordCell[]>(() => {
    const result: FeeRecordCell[] = []
    for (const row of filteredMonthly) {
      for (const m of MONTHS) {
        const key = recordKey(row.client_id, row.service_id, year, m)
        if (records[key]) result.push(records[key])
      }
    }
    for (const row of filteredYearly) {
      const key = recordKey(row.client_id, row.service_id, year, null)
      if (records[key]) result.push(records[key])
    }
    for (const row of filteredOneTime) {
      const k = otKey(row.client_id, row.service_id)
      if (oneTimeRecords[k]) result.push(oneTimeRecords[k])
    }
    return result
  }, [filteredMonthly, filteredYearly, filteredOneTime, records, oneTimeRecords, year])

  // Reset pages when filter changes
  useEffect(() => {
    setMonthlyPage(0)
    setYearlyPage(0)
    setOneTimePage(0)
  }, [filterClientId, filterServiceId])

  const hasFilter = !!filterClientId || !!filterServiceId
  const yearlyCols: GridColumn[] = [{ key: 'year', label: String(year), month: null }]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-gray-900">Fees Tracker</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track payment status for all client services
          </p>
        </div>

        {/* Year selector (applies to monthly and yearly; one-time ignores it) */}
        <div className="flex items-center border rounded-lg overflow-hidden bg-white shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-none border-r"
            onClick={() => setYear((y) => y - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="px-4 text-sm font-semibold text-gray-800 min-w-[64px] text-center select-none">
            {year}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-none border-l"
            onClick={() => setYear((y) => y + 1)}
            disabled={year >= currentYear}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Summary stats */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : (
        <SummaryBar recordsList={filteredRecordsList} />
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap gap-3 items-end">
        <div className="space-y-1">
          <Select
            value={filterClientId || '__all__'}
            onValueChange={(v) => setFilterClientId(v === '__all__' ? '' : v)}
          >
            <SelectTrigger className="w-48 h-8 text-sm">
              <SelectValue placeholder="All clients" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All clients</SelectItem>
              {allClients.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Select
            value={filterServiceId || '__all__'}
            onValueChange={(v) => setFilterServiceId(v === '__all__' ? '' : v)}
          >
            <SelectTrigger className="w-48 h-8 text-sm">
              <SelectValue placeholder="All services" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All services</SelectItem>
              {allServices.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {hasFilter && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 text-muted-foreground"
            onClick={() => {
              setFilterClientId('')
              setFilterServiceId('')
            }}
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      {/* ── One-Time Services (first) ────────────────────────────────────────── */}
      <SectionCard
        title="One-Time Services"
        subtitle="Ad-hoc or onboarding services — mark as paid once when fees are collected"
        badge={clientCount(filteredOneTime)}
        open={oneTimeOpen}
        onToggle={() => setOneTimeOpen((o) => !o)}
      >
        <OneTimeTable
          rows={filteredOneTime}
          oneTimeRecords={oneTimeRecords}
          page={oneTimePage}
          onPageChange={setOneTimePage}
          onCellClick={setSelectedCell}
          loading={isLoading}
          emptyMessage={
            hasFilter
              ? 'No one-time services match your filter.'
              : 'No one-time services assigned to any active client.'
          }
          currentYear={currentYear}
        />
      </SectionCard>

      {/* ── Monthly Services ─────────────────────────────────────────────────── */}
      <SectionCard
        title="Monthly Services"
        subtitle={`Jan–Dec ${year} · click any cell to update status · 5 clients per page`}
        badge={clientCount(filteredMonthly)}
        open={monthlyOpen}
        onToggle={() => setMonthlyOpen((o) => !o)}
      >
        <PaginatedGrid
          rows={filteredMonthly}
          records={records}
          year={year}
          columns={MONTHLY_COLS}
          feeLabel="/mo"
          page={monthlyPage}
          onPageChange={setMonthlyPage}
          onCellClick={setSelectedCell}
          loading={isLoading}
          emptyMessage={
            hasFilter
              ? 'No monthly services match your filter.'
              : 'No monthly services assigned to any active client.'
          }
        />
      </SectionCard>

      {/* ── Yearly Services ──────────────────────────────────────────────────── */}
      <SectionCard
        title="Yearly Services"
        subtitle={`${year} · one cell per service · use the year selector to review past years`}
        badge={clientCount(filteredYearly)}
        open={yearlyOpen}
        onToggle={() => setYearlyOpen((o) => !o)}
      >
        <PaginatedGrid
          rows={filteredYearly}
          records={records}
          year={year}
          columns={yearlyCols}
          page={yearlyPage}
          onPageChange={setYearlyPage}
          onCellClick={setSelectedCell}
          loading={isLoading}
          emptyMessage={
            hasFilter
              ? 'No yearly services match your filter.'
              : 'No yearly services assigned to any active client.'
          }
        />
      </SectionCard>

      {/* Cell dialog */}
      <CellDialog cell={selectedCell} onClose={() => setSelectedCell(null)} />
    </div>
  )
}
