import { useState, useMemo } from 'react'
import {
  Plus,
  Search,
  Layers,
  CheckCircle2,
  XCircle,
  Briefcase,
  Edit2,
  PowerOff,
  Power,
  RefreshCw,
} from 'lucide-react'
import {
  useServices,
  useCreateService,
  useUpdateService,
  useToggleServiceStatus,
  type ServiceWithCount,
  type ServiceInput,
} from '@/hooks/useServices'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ─── Constants ────────────────────────────────────────────────────────────────

type StatusFilter = 'all' | 'active' | 'inactive'
type Frequency = 'monthly' | 'yearly' | 'one_time'

const FREQ_LABELS: Record<Frequency, string> = {
  monthly: 'Monthly',
  yearly: 'Yearly',
  one_time: 'One-time',
}

const FREQ_STYLES: Record<Frequency, string> = {
  monthly: 'bg-indigo-50 text-indigo-700 border border-indigo-100',
  yearly: 'bg-amber-50 text-amber-700 border border-amber-100',
  one_time: 'bg-slate-50 text-slate-600 border border-slate-200',
}

const FREQ_ICONS: Record<Frequency, React.ElementType> = {
  monthly: RefreshCw,
  yearly: RefreshCw,
  one_time: CheckCircle2,
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  iconBg,
  iconColor,
}: {
  icon: React.ElementType
  label: string
  value: number
  iconBg: string
  iconColor: string
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0 ${iconBg}`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mt-1">{label}</p>
      </div>
    </div>
  )
}

// ─── Frequency Badge ──────────────────────────────────────────────────────────

function FrequencyBadge({ frequency }: { frequency: Frequency }) {
  const Icon = FREQ_ICONS[frequency]
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${FREQ_STYLES[frequency]}`}
    >
      <Icon className="w-3 h-3" />
      {FREQ_LABELS[frequency]}
    </span>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <div className="p-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5 border-b border-gray-50 last:border-0">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-64" />
          </div>
          <Skeleton className="h-5 w-20 rounded" />
          <Skeleton className="h-4 w-16 ml-auto" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
      ))}
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({
  search,
  statusFilter,
  onAddClick,
}: {
  search: string
  statusFilter: StatusFilter
  onAddClick: () => void
}) {
  const hasFilter = search.trim() || statusFilter !== 'all'
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-4">
      <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-3">
        <Briefcase className="w-7 h-7 text-gray-300" />
      </div>
      {hasFilter ? (
        <>
          <p className="font-semibold text-gray-700">No services match your search</p>
          <p className="text-sm text-gray-400 mt-1">Try adjusting your search or filter</p>
        </>
      ) : (
        <>
          <p className="font-semibold text-gray-700">No services yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-5">
            Create your first service to start assigning to clients
          </p>
          <Button onClick={onAddClick} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" /> Add Service
          </Button>
        </>
      )}
    </div>
  )
}

// ─── Service Row ──────────────────────────────────────────────────────────────

function ServiceRow({
  service,
  isLast,
  onEdit,
  onToggle,
}: {
  service: ServiceWithCount
  isLast: boolean
  onEdit: (e: React.MouseEvent) => void
  onToggle: (e: React.MouseEvent) => void
}) {
  return (
    <tr
      className={`group hover:bg-gray-50/80 transition-colors duration-100 ${
        !isLast ? 'border-b border-gray-50' : ''
      }`}
    >
      {/* Name + Description */}
      <td className="px-5 py-3.5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Briefcase className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm text-gray-900">{service.name}</p>
            {service.description ? (
              <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs" title={service.description}>
                {service.description}
              </p>
            ) : (
              <p className="text-xs text-gray-300 mt-0.5 italic">No description</p>
            )}
          </div>
        </div>
      </td>

      {/* Frequency */}
      <td className="px-5 py-3.5">
        <FrequencyBadge frequency={service.frequency} />
      </td>

      {/* Default Fee */}
      <td className="px-5 py-3.5 text-right">
        <span className="text-sm font-semibold text-gray-900">
          ${service.default_fee.toLocaleString('en-US')}
        </span>
      </td>

      {/* Client count */}
      <td className="px-5 py-3.5 text-center">
        <span
          className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
            service.client_count > 0
              ? 'bg-indigo-50 text-indigo-700'
              : 'bg-gray-100 text-gray-400'
          }`}
        >
          {service.client_count}
        </span>
      </td>

      {/* Status */}
      <td className="px-5 py-3.5">
        <Badge variant={service.is_active ? 'success' : 'danger'}>
          {service.is_active ? 'Active' : 'Inactive'}
        </Badge>
      </td>

      {/* Actions */}
      <td className="px-5 py-3.5 w-[80px]">
        <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            className="p-1.5 rounded-md hover:bg-indigo-100 text-gray-400 hover:text-indigo-700 transition-colors"
            title="Edit service"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onToggle}
            className={`p-1.5 rounded-md transition-colors text-gray-400 ${
              service.is_active
                ? 'hover:bg-red-50 hover:text-red-600'
                : 'hover:bg-green-50 hover:text-green-600'
            }`}
            title={service.is_active ? 'Deactivate service' : 'Activate service'}
          >
            {service.is_active ? (
              <PowerOff className="w-3.5 h-3.5" />
            ) : (
              <Power className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </td>
    </tr>
  )
}

// ─── Form State ───────────────────────────────────────────────────────────────

interface FormState {
  name: string
  description: string
  frequency: Frequency
  default_fee: string
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  frequency: 'monthly',
  default_fee: '',
}

interface FormErrors {
  name?: string
  default_fee?: string
}

// ─── Service Form Dialog ──────────────────────────────────────────────────────

function ServiceFormDialog({
  open,
  onClose,
  editing,
}: {
  open: boolean
  onClose: () => void
  editing: ServiceWithCount | null
}) {
  const createService = useCreateService()
  const updateService = useUpdateService()
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<FormErrors>({})

  // Sync form on open
  const [lastOpen, setLastOpen] = useState(false)
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      if (editing) {
        setForm({
          name: editing.name,
          description: editing.description ?? '',
          frequency: editing.frequency,
          default_fee: editing.default_fee.toString(),
        })
      } else {
        setForm(EMPTY_FORM)
      }
      setErrors({})
    }
  }

  function validate(): boolean {
    const e: FormErrors = {}
    if (!form.name.trim()) e.name = 'Service name is required'
    const fee = parseFloat(form.default_fee)
    if (form.default_fee.trim() === '') {
      e.default_fee = 'Default fee is required'
    } else if (isNaN(fee) || fee < 0) {
      e.default_fee = 'Please enter a valid fee (0 or more)'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    const input: ServiceInput = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      frequency: form.frequency,
      default_fee: parseFloat(form.default_fee),
    }

    if (editing) {
      updateService.mutate({ id: editing.id, ...input }, { onSuccess: onClose })
    } else {
      createService.mutate(input, { onSuccess: onClose })
    }
  }

  const isPending = createService.isPending || updateService.isPending

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit Service' : 'Add New Service'}</DialogTitle>
          <DialogDescription>
            {editing
              ? 'Update service details below.'
              : 'Define a new service for your clients.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-1">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="sf_name">
              Service Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="sf_name"
              placeholder="e.g. GST Filing, Income Tax Return"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className={errors.name ? 'border-red-400 focus-visible:ring-red-300' : ''}
            />
            {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="sf_description">Description</Label>
            <textarea
              id="sf_description"
              rows={2}
              placeholder="Brief description of what this service includes…"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
            />
          </div>

          {/* Frequency */}
          <div className="space-y-1.5">
            <Label htmlFor="sf_frequency">Billing Frequency</Label>
            <Select
              value={form.frequency}
              onValueChange={(v) => setForm((f) => ({ ...f, frequency: v as Frequency }))}
            >
              <SelectTrigger id="sf_frequency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" />
                    Monthly
                  </span>
                </SelectItem>
                <SelectItem value="yearly">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                    Yearly
                  </span>
                </SelectItem>
                <SelectItem value="one_time">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-slate-400 inline-block" />
                    One-time
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Default Fee */}
          <div className="space-y-1.5">
            <Label htmlFor="sf_fee">
              Default Fee <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500 font-medium pointer-events-none">
                $
              </span>
              <Input
                id="sf_fee"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                value={form.default_fee}
                onChange={(e) => setForm((f) => ({ ...f, default_fee: e.target.value }))}
                className={`pl-7 ${errors.default_fee ? 'border-red-400 focus-visible:ring-red-300' : ''}`}
              />
            </div>
            {errors.default_fee ? (
              <p className="text-xs text-red-500">{errors.default_fee}</p>
            ) : (
              <p className="text-xs text-gray-400">Can be overridden per client when assigning.</p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? editing
                  ? 'Saving…'
                  : 'Creating…'
                : editing
                ? 'Save Changes'
                : 'Create Service'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Confirm Toggle Dialog ────────────────────────────────────────────────────

function ConfirmToggleDialog({
  service,
  onClose,
}: {
  service: ServiceWithCount | null
  onClose: () => void
}) {
  const toggleStatus = useToggleServiceStatus()

  function handleConfirm() {
    if (!service) return
    toggleStatus.mutate({ id: service.id, is_active: !service.is_active }, { onSuccess: onClose })
  }

  return (
    <Dialog open={!!service} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {service?.is_active ? 'Deactivate Service' : 'Activate Service'}
          </DialogTitle>
          <DialogDescription>
            {service?.is_active
              ? `"${service?.name}" will be marked inactive. Existing client assignments won't be affected but no new assignments can be made.`
              : `"${service?.name}" will be marked active and available for client assignments.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={toggleStatus.isPending}>
            Cancel
          </Button>
          <Button
            variant={service?.is_active ? 'destructive' : 'default'}
            onClick={handleConfirm}
            disabled={toggleStatus.isPending}
          >
            {toggleStatus.isPending
              ? 'Processing…'
              : service?.is_active
              ? 'Deactivate'
              : 'Activate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ServicesPage() {
  const { data: services = [], isLoading } = useServices()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active')
  const [freqFilter, setFreqFilter] = useState<Frequency | 'all'>('all')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingService, setEditingService] = useState<ServiceWithCount | null>(null)
  const [confirmService, setConfirmService] = useState<ServiceWithCount | null>(null)

  // Stats
  const totalCount = services.length
  const activeCount = services.filter((s) => s.is_active).length
  const inactiveCount = services.filter((s) => !s.is_active).length

  // Filtered list
  const filtered = useMemo(() => {
    return services.filter((s) => {
      const statusMatch =
        statusFilter === 'all' ||
        (statusFilter === 'active' && s.is_active) ||
        (statusFilter === 'inactive' && !s.is_active)
      if (!statusMatch) return false

      const freqMatch = freqFilter === 'all' || s.frequency === freqFilter
      if (!freqMatch) return false

      const q = search.toLowerCase().trim()
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        (s.description ?? '').toLowerCase().includes(q)
      )
    })
  }, [services, search, statusFilter, freqFilter])

  function openAdd() {
    setEditingService(null)
    setIsFormOpen(true)
  }

  function openEdit(service: ServiceWithCount, e: React.MouseEvent) {
    e.stopPropagation()
    setEditingService(service)
    setIsFormOpen(true)
  }

  function openConfirm(service: ServiceWithCount, e: React.MouseEvent) {
    e.stopPropagation()
    setConfirmService(service)
  }

  return (
    <div className="space-y-6">
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">Services</h1>
          <p className="text-sm text-gray-500 mt-0.5">Define and manage your service catalog</p>
        </div>
        <Button onClick={openAdd} className="gap-2 flex-shrink-0">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Service</span>
          <span className="sm:hidden">Add</span>
        </Button>
      </div>

      {/* ── Stats ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={Layers}
          label="Total Services"
          value={totalCount}
          iconBg="bg-indigo-50"
          iconColor="text-indigo-600"
        />
        <StatCard
          icon={CheckCircle2}
          label="Active"
          value={activeCount}
          iconBg="bg-green-50"
          iconColor="text-green-600"
        />
        <StatCard
          icon={XCircle}
          label="Inactive"
          value={inactiveCount}
          iconBg="bg-red-50"
          iconColor="text-red-500"
        />
      </div>

      {/* ── Table Card ───────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-3.5 border-b border-gray-100">
          {/* Search */}
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <Input
              placeholder="Search services…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-0.5 bg-gray-100 rounded-lg p-1">
            {(['all', 'active', 'inactive'] as StatusFilter[]).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all capitalize ${
                  statusFilter === s
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Frequency filter */}
          <div className="flex items-center gap-0.5 bg-gray-100 rounded-lg p-1">
            {([
              { value: 'all', label: 'All Types' },
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: 'Yearly' },
              { value: 'one_time', label: 'One-time' },
            ] as { value: Frequency | 'all'; label: string }[]).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setFreqFilter(opt.value)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                  freqFilter === opt.value
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {!isLoading && filtered.length > 0 && (
            <span className="text-xs text-gray-400 ml-auto">
              {filtered.length} of {totalCount}
            </span>
          )}
        </div>

        {/* Table / States */}
        {isLoading ? (
          <TableSkeleton />
        ) : filtered.length === 0 ? (
          <EmptyState search={search} statusFilter={statusFilter} onAddClick={openAdd} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-5 py-3">
                    Service
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-5 py-3">
                    Frequency
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide px-5 py-3">
                    Default Fee
                  </th>
                  <th className="text-center text-xs font-semibold text-gray-500 uppercase tracking-wide px-5 py-3">
                    Clients
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-5 py-3">
                    Status
                  </th>
                  <th className="px-5 py-3 w-[80px]" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((service, idx) => (
                  <ServiceRow
                    key={service.id}
                    service={service}
                    isLast={idx === filtered.length - 1}
                    onEdit={(e) => openEdit(service, e)}
                    onToggle={(e) => openConfirm(service, e)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Legend ───────────────────────────────────────────────────────── */}
      {!isLoading && services.length > 0 && (
        <div className="flex items-center gap-4 px-1">
          <p className="text-xs text-gray-400 font-medium">Frequency:</p>
          {(['monthly', 'yearly', 'one_time'] as Frequency[]).map((f) => (
            <span key={f} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${FREQ_STYLES[f]}`}>
              {FREQ_LABELS[f]}
            </span>
          ))}
        </div>
      )}

      {/* ── Dialogs ───────────────────────────────────────────────────────── */}
      <ServiceFormDialog
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        editing={editingService}
      />

      <ConfirmToggleDialog
        service={confirmService}
        onClose={() => setConfirmService(null)}
      />
    </div>
  )
}
