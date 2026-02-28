import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  useTimeEntries,
  useActiveClientsSimple,
  useActiveServicesSimple,
  useClientServices,
  useTimeChartData,
  useCreateTimeEntry,
  useUpdateTimeEntry,
  useDeleteTimeEntry,
  type TimeEntryRow,
  type TimeEntryFilters,
  type TimeEntryInput,
} from '@/hooks/useTimeEntries'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts'
import { Pencil, Trash2, Clock, X, ChevronLeft, ChevronRight } from 'lucide-react'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const today = new Date().toISOString().split('T')[0]
const PAGE_SIZE = 10

function fmtDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

type AddFormState = Omit<TimeEntryInput, 'minutes'> & { hours: number; mins: number }

const emptyForm: AddFormState = {
  client_id: '',
  service_id: '',
  date: today,
  hours: 0,
  mins: 0,
  notes: null,
}

// ─── Chart components ─────────────────────────────────────────────────────────

const BAR_COLORS = ['#3730a3', '#4338ca', '#4f46e5', '#6366f1', '#818cf8', '#a5b4fc', '#c7d2fe', '#e0e7ff']

function ChartTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md px-3 py-2 text-sm">
      <p className="font-medium text-gray-800 mb-0.5">{payload[0].payload.name}</p>
      <p className="text-indigo-600 font-semibold">{payload[0].value}h</p>
    </div>
  )
}

interface HoursChartProps {
  data: { name: string; hours: number }[]
  loading: boolean
  label: string
}

function HoursChart({ data, loading, label }: HoursChartProps) {
  if (loading) return <Skeleton className="h-56 w-full" />
  if (!data.length) {
    return (
      <div className="h-56 flex flex-col items-center justify-center gap-2 text-muted-foreground">
        <Clock className="h-6 w-6 opacity-25" />
        <p className="text-sm">No {label.toLowerCase()} data yet</p>
      </div>
    )
  }
  const chartHeight = Math.max(180, data.length * 36)
  return (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ left: 0, right: 52, top: 2, bottom: 2 }}
      >
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="name"
          width={130}
          tick={{ fontSize: 12, fill: '#374151' }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: '#eef2ff' }} />
        <Bar dataKey="hours" radius={[0, 4, 4, 0]} maxBarSize={28}>
          {data.map((_, i) => (
            <Cell key={i} fill={BAR_COLORS[Math.min(i, BAR_COLORS.length - 1)]} />
          ))}
          <LabelList
            dataKey="hours"
            position="right"
            style={{ fontSize: 12, fill: '#4b5563', fontWeight: 500 }}
            formatter={(v: number) => `${v}h`}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TimeTrackingPage() {
  const { session } = useAuth()

  const [filters, setFilters] = useState<TimeEntryFilters>({})
  const [page, setPage] = useState(0)
  const [form, setForm] = useState<AddFormState>(emptyForm)
  const [editEntry, setEditEntry] = useState<TimeEntryRow | null>(null)
  const [editForm, setEditForm] = useState<TimeEntryInput>({ client_id: '', service_id: '', date: today, minutes: 0, notes: null })
  const [editHours, setEditHours] = useState(0)
  const [editMins, setEditMins] = useState(0)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const { data: clients = [], isLoading: clientsLoading } = useActiveClientsSimple()
  const { data: services = [] } = useActiveServicesSimple()
  const { data: entries = [], isLoading: entriesLoading } = useTimeEntries(filters)
  const { data: chartData, isLoading: chartLoading } = useTimeChartData()
  // Client-scoped services for add form and edit dialog
  const { data: addFormServices = [], isLoading: addServicesLoading } = useClientServices(form.client_id || undefined)
  const { data: editFormServices = [], isLoading: editServicesLoading } = useClientServices(editForm.client_id || undefined)

  const createMutation = useCreateTimeEntry()
  const updateMutation = useUpdateTimeEntry()
  const deleteMutation = useDeleteTimeEntry()

  const hasFilters = !!(filters.client_id || filters.service_id || filters.date_from || filters.date_to)

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setPage(0)
  }, [filters])

  // Derived values
  const totalMinutes = entries.reduce((s, e) => s + e.minutes, 0)
  const totalPages = Math.ceil(entries.length / PAGE_SIZE)
  const pagedEntries = entries.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault()
    const totalMins = form.hours * 60 + form.mins
    if (!form.client_id || !form.service_id || !form.date || totalMins <= 0 || !session) return
    const { hours: _h, mins: _m, ...rest } = form
    createMutation.mutate(
      { ...rest, minutes: totalMins, user_id: session.user.id },
      { onSuccess: () => setForm({ ...emptyForm }) }
    )
  }

  function openEdit(entry: TimeEntryRow) {
    setEditEntry(entry)
    setEditForm({
      client_id: entry.client_id,
      service_id: entry.service_id,
      date: entry.date,
      minutes: entry.minutes,
      notes: entry.notes,
    })
    setEditHours(Math.floor(entry.minutes / 60))
    setEditMins(entry.minutes % 60)
  }

  function handleEditSave() {
    if (!editEntry) return
    const totalMins = editHours * 60 + editMins
    updateMutation.mutate(
      { id: editEntry.id, ...editForm, minutes: totalMins },
      { onSuccess: () => setEditEntry(null) }
    )
  }

  function confirmDelete() {
    if (!deleteId) return
    deleteMutation.mutate(deleteId, { onSuccess: () => setDeleteId(null) })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Time Tracking</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Log and review time entries across clients and services
        </p>
      </div>

      {/* Quick Entry Form */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-500" />
            Log Time
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-3 space-y-1.5">
              <Label>Client</Label>
              <Select
                value={form.client_id}
                onValueChange={(v) => setForm((f) => ({ ...f, client_id: v, service_id: '' }))}
              >
                <SelectTrigger disabled={clientsLoading}>
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <Label>Service</Label>
              <Select
                value={form.service_id}
                onValueChange={(v) => setForm((f) => ({ ...f, service_id: v }))}
                disabled={!form.client_id || addServicesLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={form.client_id ? (addServicesLoading ? 'Loading…' : 'Select service') : 'Select a client first'} />
                </SelectTrigger>
                <SelectContent>
                  {addFormServices.length === 0 && form.client_id && !addServicesLoading ? (
                    <div className="px-3 py-4 text-sm text-muted-foreground text-center">
                      No services assigned to this client
                    </div>
                  ) : (
                    addFormServices.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={form.date}
                max={today}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                required
              />
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <Label>
                Duration{' '}
                {(form.hours > 0 || form.mins > 0) && (
                  <span className="text-muted-foreground text-xs">
                    ({fmtDuration(form.hours * 60 + form.mins)})
                  </span>
                )}
              </Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.hours || ''}
                    onChange={(e) => setForm((f) => ({ ...f, hours: Math.max(0, Number(e.target.value)) }))}
                    className="pr-6"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">h</span>
                </div>
                <div className="relative flex-1">
                  <Input
                    type="number"
                    min="0"
                    max="59"
                    placeholder="0"
                    value={form.mins || ''}
                    onChange={(e) => setForm((f) => ({ ...f, mins: Math.min(59, Math.max(0, Number(e.target.value))) }))}
                    className="pr-7"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">m</span>
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-1 flex items-end">
              <Button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                disabled={createMutation.isPending || !form.client_id || !form.service_id || (form.hours === 0 && form.mins === 0)}
              >
                {createMutation.isPending ? 'Adding…' : 'Add'}
              </Button>
            </div>

            <div className="sm:col-span-2 lg:col-span-12 space-y-1.5">
              <Label>
                Notes{' '}
                <span className="text-muted-foreground text-xs">(optional)</span>
              </Label>
              <Input
                placeholder="Brief description of work done"
                value={form.notes ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value || null }))}
              />
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-end">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Client</Label>
          <Select
            value={filters.client_id ?? '__all__'}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, client_id: v === '__all__' ? undefined : v }))
            }
          >
            <SelectTrigger className="w-44 h-8 text-sm">
              <SelectValue placeholder="All clients" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All clients</SelectItem>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Service</Label>
          <Select
            value={filters.service_id ?? '__all__'}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, service_id: v === '__all__' ? undefined : v }))
            }
          >
            <SelectTrigger className="w-44 h-8 text-sm">
              <SelectValue placeholder="All services" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All services</SelectItem>
              {services.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">From</Label>
          <Input
            type="date"
            className="h-8 text-sm w-36"
            value={filters.date_from ?? ''}
            onChange={(e) =>
              setFilters((f) => ({ ...f, date_from: e.target.value || undefined }))
            }
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">To</Label>
          <Input
            type="date"
            className="h-8 text-sm w-36"
            value={filters.date_to ?? ''}
            onChange={(e) =>
              setFilters((f) => ({ ...f, date_to: e.target.value || undefined }))
            }
          />
        </div>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 text-muted-foreground"
            onClick={() => setFilters({})}
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      {/* Summary strip */}
      {!entriesLoading && entries.length > 0 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            <span className="font-semibold text-gray-800">{entries.length}</span>{' '}
            {entries.length === 1 ? 'entry' : 'entries'}
            {' · '}
            <span className="font-semibold text-indigo-700">{fmtDuration(totalMinutes)}</span>
            {' '}total
          </span>
          {totalPages > 1 && (
            <span className="text-xs text-muted-foreground">
              Page {page + 1} of {totalPages}
            </span>
          )}
        </div>
      )}

      {/* Entry Table */}
      <Card>
        <CardContent className="p-0">
          {entriesLoading ? (
            <div className="p-4 space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Clock className="h-8 w-8 text-muted-foreground/30 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">No time entries found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {hasFilters ? 'Try clearing the filters above' : 'Log your first entry using the form above'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50/60">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Date</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Client</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Service</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground whitespace-nowrap">Duration</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">By</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Notes</th>
                    <th className="px-4 py-3 w-20" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pagedEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                        {new Date(entry.date + 'T00:00:00Z').toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {entry.client?.business_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {entry.service?.name ?? '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-indigo-700 font-medium">
                          <Clock className="h-3.5 w-3.5" />
                          {fmtDuration(entry.minutes)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {entry.profile?.full_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-500 max-w-xs truncate">
                        {entry.notes ?? <span className="text-muted-foreground/40">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-gray-500 hover:text-gray-700"
                            onClick={() => openEdit(entry)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-400 hover:text-red-600 hover:bg-red-50"
                            onClick={() => setDeleteId(entry.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {/* Pagination bar */}
          {!entriesLoading && totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t text-sm bg-gray-50/40">
              <span className="text-muted-foreground text-xs">
                Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, entries.length)} of {entries.length} entries
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 text-xs"
                  onClick={() => setPage((p) => p - 1)}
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
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= totalPages - 1}
                >
                  Next
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-semibold text-gray-800">Hours by Client</CardTitle>
            <p className="text-xs text-muted-foreground">Last 12 weeks · top 8</p>
          </CardHeader>
          <CardContent className="pt-3">
            <HoursChart
              data={chartData?.perClient ?? []}
              loading={chartLoading}
              label="Client"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-semibold text-gray-800">Hours by Service</CardTitle>
            <p className="text-xs text-muted-foreground">Last 12 weeks</p>
          </CardHeader>
          <CardContent className="pt-3">
            <HoursChart
              data={chartData?.perService ?? []}
              loading={chartLoading}
              label="Service"
            />
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editEntry} onOpenChange={(open) => { if (!open) setEditEntry(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Time Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Client</Label>
                <Select
                  value={editForm.client_id}
                  onValueChange={(v) => setEditForm((f) => ({ ...f, client_id: v, service_id: '' }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Service</Label>
                <Select
                  value={editForm.service_id}
                  onValueChange={(v) => setEditForm((f) => ({ ...f, service_id: v }))}
                  disabled={!editForm.client_id || editServicesLoading}
                >
                  <SelectTrigger><SelectValue placeholder={editServicesLoading ? 'Loading…' : 'Select service'} /></SelectTrigger>
                  <SelectContent>
                    {editFormServices.length === 0 && editForm.client_id && !editServicesLoading ? (
                      <div className="px-3 py-4 text-sm text-muted-foreground text-center">
                        No services assigned
                      </div>
                    ) : (
                      editFormServices.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={editForm.date}
                  max={today}
                  onChange={(e) => setEditForm((f) => ({ ...f, date: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>
                  Duration{' '}
                  {(editHours > 0 || editMins > 0) && (
                    <span className="text-muted-foreground text-xs">
                      ({fmtDuration(editHours * 60 + editMins)})
                    </span>
                  )}
                </Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={editHours || ''}
                      onChange={(e) => setEditHours(Math.max(0, Number(e.target.value)))}
                      className="pr-6"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">h</span>
                  </div>
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      min="0"
                      max="59"
                      placeholder="0"
                      value={editMins || ''}
                      onChange={(e) => setEditMins(Math.min(59, Math.max(0, Number(e.target.value))))}
                      className="pr-7"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">m</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                rows={2}
                value={editForm.notes ?? ''}
                onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value || null }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditEntry(null)}>
              Cancel
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={handleEditSave}
              disabled={
                updateMutation.isPending ||
                !editForm.client_id ||
                !editForm.service_id ||
                (editHours === 0 && editMins === 0)
              }
            >
              {updateMutation.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteId} onOpenChange={(open) => { if (!open) setDeleteId(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Time Entry?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
