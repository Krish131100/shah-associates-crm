import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  User,
  Users,
  Calendar,
  Clock,
  Edit2,
  PowerOff,
  Power,
  Hash,
  Briefcase,
  AlertCircle,
  DollarSign,
  CheckSquare,
  Plus,
  Trash2,
  Check,
} from 'lucide-react'
import {
  useClientDetail,
  useClientTimeEntries,
  useClientFeeSummary,
  useClientTaskSummary,
  useActiveProfiles,
  useUpdateClient,
  useToggleClientStatus,
  type ClientInput,
} from '@/hooks/useClients'
import {
  useActiveServices,
  useUnassignService,
  useBulkAssignServices,
  useUpdateAssignmentFee,
} from '@/hooks/useServices'
import type { Service } from '@/types'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const FREQUENCY_LABELS: Record<string, string> = {
  monthly: 'Monthly',
  yearly: 'Yearly',
  one_time: 'One-time',
}

// ─── Info Card ────────────────────────────────────────────────────────────────

function InfoCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-start gap-3">
      <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-indigo-600" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
        <div className="text-sm font-semibold text-gray-900 mt-1 break-words">{value}</div>
      </div>
    </div>
  )
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({
  title,
  count,
  action,
  children,
}: {
  title: string
  count?: number
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
        <h2 className="font-semibold text-gray-900 text-sm">{title}</h2>
        {count !== undefined && (
          <span className="text-xs font-medium bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
            {count}
          </span>
        )}
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </div>
  )
}

// ─── Assign Service Dialog ────────────────────────────────────────────────────

function AssignServiceDialog({
  open,
  onClose,
  clientId,
  activeServices,
  alreadyAssignedIds,
}: {
  open: boolean
  onClose: () => void
  clientId: string
  activeServices: Service[]
  alreadyAssignedIds: Set<string>
}) {
  const bulkAssign = useBulkAssignServices()
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const [lastOpen, setLastOpen] = useState(false)
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) setSelectedIds(new Set())
  }

  const available = activeServices.filter((s) => !alreadyAssignedIds.has(s.id))
  const allSelected = available.length > 0 && selectedIds.size === available.length

  function toggleService(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(available.map((s) => s.id)))
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (selectedIds.size === 0) return
    bulkAssign.mutate(
      { client_id: clientId, service_ids: [...selectedIds] },
      { onSuccess: onClose }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Services</DialogTitle>
          <DialogDescription>
            Select one or more services to assign at their default fee.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-3 pt-1">
          {available.length === 0 ? (
            <>
              <div className="text-center py-6">
                <Briefcase className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">All active services are already assigned</p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={onClose}>
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between px-0.5">
                <span className="text-xs text-gray-500">
                  {available.length} service{available.length !== 1 ? 's' : ''} available
                </span>
                <button
                  type="button"
                  onClick={toggleAll}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  {allSelected ? 'Deselect all' : 'Select all'}
                </button>
              </div>

              <div className="border border-gray-200 rounded-lg overflow-y-auto max-h-56">
                {available.map((s, i) => {
                  const checked = selectedIds.has(s.id)
                  const freqColor =
                    s.frequency === 'monthly'
                      ? 'bg-indigo-50 text-indigo-700'
                      : s.frequency === 'yearly'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-50 text-slate-600'
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleService(s.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                        i < available.length - 1 ? 'border-b border-gray-100' : ''
                      } ${checked ? 'bg-indigo-50/60' : 'hover:bg-gray-50'}`}
                    >
                      <div
                        className={`w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                          checked ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                      <span className="text-sm font-medium text-gray-800 flex-1 min-w-0 truncate">
                        {s.name}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded font-medium flex-shrink-0 ${freqColor}`}>
                        {s.frequency === 'monthly'
                          ? 'Monthly'
                          : s.frequency === 'yearly'
                          ? 'Yearly'
                          : 'One-time'}
                      </span>
                      <span className="text-xs text-gray-400 flex-shrink-0 w-16 text-right">
                        ${s.default_fee.toLocaleString('en-US')}
                      </span>
                    </button>
                  )
                })}
              </div>

              {selectedIds.size > 0 && (
                <p className="text-xs text-indigo-600 font-medium px-0.5">
                  {selectedIds.size} service{selectedIds.size !== 1 ? 's' : ''} selected
                </p>
              )}

              <DialogFooter className="pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={bulkAssign.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={bulkAssign.isPending || selectedIds.size === 0}>
                  {bulkAssign.isPending
                    ? 'Assigning…'
                    : selectedIds.size > 0
                    ? `Assign (${selectedIds.size})`
                    : 'Assign'}
                </Button>
              </DialogFooter>
            </>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Edit Fee Dialog ──────────────────────────────────────────────────────────

type EditFeeTarget = {
  assignmentId: string
  serviceName: string
  defaultFee: number
  currentCustomFee: number | null
}

function EditFeeDialog({
  target,
  onClose,
  clientId,
}: {
  target: EditFeeTarget | null
  onClose: () => void
  clientId: string
}) {
  const updateFee = useUpdateAssignmentFee()
  const [feeInput, setFeeInput] = useState('')
  const [error, setError] = useState('')

  const [lastTarget, setLastTarget] = useState<EditFeeTarget | null>(null)
  if (target !== lastTarget) {
    setLastTarget(target)
    if (target) {
      setFeeInput(target.currentCustomFee != null ? target.currentCustomFee.toString() : '')
      setError('')
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!target) return
    const trimmed = feeInput.trim()
    const parsed = trimmed ? parseFloat(trimmed) : null
    if (trimmed && (isNaN(parsed!) || parsed! < 0)) {
      setError('Please enter a valid amount')
      return
    }
    setError('')
    updateFee.mutate(
      { assignment_id: target.assignmentId, custom_fee: parsed, client_id: clientId },
      { onSuccess: onClose }
    )
  }

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-xs">
        <DialogHeader>
          <DialogTitle>Edit Fee</DialogTitle>
          <DialogDescription>
            Override the fee for{' '}
            <span className="font-medium text-gray-800">{target?.serviceName}</span> for this
            client only.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-1">
          <div className="rounded-lg bg-gray-50 border border-gray-100 px-3 py-2 text-xs text-gray-600">
            Default fee:{' '}
            <span className="font-semibold">
              ${target?.defaultFee.toLocaleString('en-US')}
            </span>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ef_fee">Custom Fee</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500 pointer-events-none font-medium">
                $
              </span>
              <Input
                id="ef_fee"
                type="number"
                min="0"
                step="1"
                placeholder={target?.defaultFee.toString() ?? '0'}
                value={feeInput}
                onChange={(e) => { setFeeInput(e.target.value); setError('') }}
                className="pl-7"
              />
            </div>
            {error ? (
              <p className="text-xs text-red-500">{error}</p>
            ) : (
              <p className="text-xs text-gray-400">
                Leave blank to revert to the default service fee.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={updateFee.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateFee.isPending}>
              {updateFee.isPending ? 'Saving…' : 'Save Fee'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Page skeleton ────────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-4" />
        <Skeleton className="h-4 w-32" />
      </div>
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[76px] rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
      <Skeleton className="h-48 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  )
}

// ─── Edit Form Dialog ─────────────────────────────────────────────────────────

function EditClientDialog({
  open,
  onClose,
  clientId,
  initialValues,
  profiles,
}: {
  open: boolean
  onClose: () => void
  clientId: string
  initialValues: {
    business_name: string
    client_code: string
    contact_person: string
    account_manager_id: string
  }
  profiles: { id: string; full_name: string; email: string }[]
}) {
  const updateClient = useUpdateClient()
  const [form, setForm] = useState(initialValues)
  const [errors, setErrors] = useState<Partial<typeof form>>({})

  // Sync when dialog opens
  const [lastOpen, setLastOpen] = useState(false)
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      setForm(initialValues)
      setErrors({})
    }
  }

  function validate(): boolean {
    const e: Partial<typeof form> = {}
    if (!form.business_name.trim()) e.business_name = 'Business name is required'
    if (!form.client_code.trim()) {
      e.client_code = 'Client code is required'
    } else if (!/^[A-Za-z0-9_-]+$/.test(form.client_code.trim())) {
      e.client_code = 'Only letters, numbers, hyphens, and underscores'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    const input: ClientInput = {
      business_name: form.business_name.trim(),
      client_code: form.client_code.trim().toUpperCase(),
      contact_person: form.contact_person.trim(),
      account_manager_id: form.account_manager_id || null,
    }
    updateClient.mutate({ id: clientId, ...input }, { onSuccess: onClose })
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Client</DialogTitle>
          <DialogDescription>Update the client information below.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor="edit_business_name">
              Business Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="edit_business_name"
              value={form.business_name}
              onChange={(e) => setForm((f) => ({ ...f, business_name: e.target.value }))}
              className={errors.business_name ? 'border-red-400 focus-visible:ring-red-300' : ''}
            />
            {errors.business_name && (
              <p className="text-xs text-red-500">{errors.business_name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit_client_code">
              Client Code <span className="text-red-500">*</span>
            </Label>
            <Input
              id="edit_client_code"
              value={form.client_code}
              onChange={(e) =>
                setForm((f) => ({ ...f, client_code: e.target.value.toUpperCase() }))
              }
              className={`font-mono ${errors.client_code ? 'border-red-400 focus-visible:ring-red-300' : ''}`}
            />
            {errors.client_code && (
              <p className="text-xs text-red-500">{errors.client_code}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit_contact_person">Contact Person</Label>
            <Input
              id="edit_contact_person"
              value={form.contact_person}
              onChange={(e) => setForm((f) => ({ ...f, contact_person: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Account Manager</Label>
            <Select
              value={form.account_manager_id || '__none__'}
              onValueChange={(v) =>
                setForm((f) => ({
                  ...f,
                  account_manager_id: v === '__none__' ? '' : v,
                }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Not assigned" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">
                  <span className="text-gray-400">Not assigned</span>
                </SelectItem>
                {profiles.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.full_name || p.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={updateClient.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateClient.isPending}>
              {updateClient.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: client, isLoading, isError } = useClientDetail(id ?? '')
  const { data: timeEntries = [], isLoading: timeLoading } = useClientTimeEntries(id ?? '')
  const { data: feeSummary } = useClientFeeSummary(id ?? '')
  const { data: taskSummary } = useClientTaskSummary(id ?? '')
  const { data: profiles = [] } = useActiveProfiles()
  const { data: activeServices = [] } = useActiveServices()
  const toggleStatus = useToggleClientStatus()
  const unassignService = useUnassignService()

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isAssignOpen, setIsAssignOpen] = useState(false)
  const [unassignTarget, setUnassignTarget] = useState<{ id: string; name: string } | null>(null)
  const [editFeeTarget, setEditFeeTarget] = useState<EditFeeTarget | null>(null)

  // ── Loading state ──────────────────────────────────────────────────────────
  if (isLoading) return <PageSkeleton />

  // ── Error / not found ──────────────────────────────────────────────────────
  if (isError || !client) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center max-w-5xl">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8 text-red-400" />
        </div>
        <p className="font-semibold text-gray-800 text-lg">Client not found</p>
        <p className="text-sm text-gray-400 mt-1 mb-6">
          This client may have been removed or the link is invalid.
        </p>
        <Button variant="outline" onClick={() => navigate('/clients')}>
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Clients
        </Button>
      </div>
    )
  }

  const allServices = client.client_services ?? []
  const activeServiceCount = allServices.filter((cs) => cs.is_active).length

  // IDs of services that are currently actively assigned — used to filter the assign dialog
  const alreadyAssignedIds = new Set(
    allServices
      .filter((cs) => cs.is_active && cs.service != null)
      .map((cs) => cs.service!.id)
  )

  function handleToggle() {
    if (!client) return
    toggleStatus.mutate(
      { id: client.id, is_active: !client.is_active },
      { onSuccess: () => setIsConfirmOpen(false) }
    )
  }

  const editInitialValues = {
    business_name: client.business_name,
    client_code: client.client_code,
    contact_person: client.contact_person || '',
    account_manager_id: client.account_manager_id || '',
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* ── Breadcrumb ──────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-2 text-sm">
        <button
          onClick={() => navigate('/clients')}
          className="flex items-center gap-1.5 text-gray-500 hover:text-indigo-600 transition-colors font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Clients
        </button>
        <span className="text-gray-300">/</span>
        <span className="text-gray-900 font-medium truncate max-w-[260px]">
          {client.business_name}
        </span>
      </nav>

      {/* ── Hero Card ────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          {/* Left: Avatar + Name + Badges */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
              <span className="text-2xl font-bold text-indigo-700 leading-none select-none">
                {client.business_name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 leading-tight">
                {client.business_name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="font-mono text-xs font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md border border-indigo-100">
                  {client.client_code}
                </span>
                <Badge variant={client.is_active ? 'success' : 'danger'}>
                  {client.is_active ? 'Active' : 'Inactive'}
                </Badge>
                {activeServiceCount > 0 && (
                  <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                    {activeServiceCount} active service{activeServiceCount !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditOpen(true)}
              className="gap-1.5"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit
            </Button>
            <Button
              variant={client.is_active ? 'destructive' : 'default'}
              size="sm"
              onClick={() => setIsConfirmOpen(true)}
              className="gap-1.5"
            >
              {client.is_active ? (
                <>
                  <PowerOff className="w-3.5 h-3.5" />
                  Deactivate
                </>
              ) : (
                <>
                  <Power className="w-3.5 h-3.5" />
                  Activate
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* ── Info Grid ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <InfoCard
          icon={User}
          label="Contact Person"
          value={client.contact_person || <span className="text-gray-400 font-normal">Not set</span>}
        />
        <InfoCard
          icon={Users}
          label="Account Manager"
          value={
            client.account_manager?.full_name ||
            client.account_manager?.email || (
              <span className="text-gray-400 font-normal">Not assigned</span>
            )
          }
        />
        <InfoCard
          icon={Hash}
          label="Client Code"
          value={<span className="font-mono">{client.client_code}</span>}
        />
        <InfoCard
          icon={Calendar}
          label="Client Since"
          value={formatDate(client.created_at)}
        />
      </div>

      {/* ── At-a-glance: Fees & Tasks ────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Fee Status */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                Fee Status
              </p>
              <p className="text-xs text-gray-500">
                {feeSummary ? `${feeSummary.year}` : 'Current year'}
              </p>
            </div>
          </div>
          {feeSummary && feeSummary.total > 0 ? (
            <div className="flex items-center gap-4">
              <div>
                <p className="text-xl font-bold text-gray-900">{feeSummary.paid}</p>
                <p className="text-xs text-green-600 font-medium">Paid</p>
              </div>
              <div className="h-8 w-px bg-gray-100" />
              <div>
                <p className="text-xl font-bold text-gray-900">{feeSummary.unpaid}</p>
                <p className="text-xs text-red-500 font-medium">Unpaid</p>
              </div>
              <div className="ml-auto">
                <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500 rounded-full transition-all"
                    style={{
                      width: `${feeSummary.total > 0 ? (feeSummary.paid / feeSummary.total) * 100 : 0}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1 text-right">
                  {feeSummary.total > 0
                    ? `${Math.round((feeSummary.paid / feeSummary.total) * 100)}%`
                    : '0%'}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400">No fee records for this year</p>
          )}
        </div>

        {/* Task Status */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center flex-shrink-0">
              <CheckSquare className="w-4 h-4 text-violet-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                Task Status
              </p>
              <p className="text-xs text-gray-500">
                {taskSummary
                  ? new Date(taskSummary.year, taskSummary.month - 1).toLocaleDateString('en-IN', {
                      month: 'long',
                      year: 'numeric',
                    })
                  : 'This month'}
              </p>
            </div>
          </div>
          {taskSummary && taskSummary.total > 0 ? (
            <div className="flex items-center gap-4">
              <div>
                <p className="text-xl font-bold text-gray-900">{taskSummary.done}</p>
                <p className="text-xs text-green-600 font-medium">Done</p>
              </div>
              <div className="h-8 w-px bg-gray-100" />
              <div>
                <p className="text-xl font-bold text-gray-900">{taskSummary.pending}</p>
                <p className="text-xs text-yellow-600 font-medium">Pending</p>
              </div>
              <div className="ml-auto">
                <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-violet-500 rounded-full transition-all"
                    style={{
                      width: `${taskSummary.total > 0 ? (taskSummary.done / taskSummary.total) * 100 : 0}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1 text-right">
                  {taskSummary.total > 0
                    ? `${Math.round((taskSummary.done / taskSummary.total) * 100)}%`
                    : '0%'}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400">No tasks recorded this month</p>
          )}
        </div>
      </div>

      {/* ── Assigned Services ────────────────────────────────────────────── */}
      <Section
        title="Assigned Services"
        count={allServices.length}
        action={
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 h-7 text-xs"
            onClick={() => setIsAssignOpen(true)}
          >
            <Plus className="w-3.5 h-3.5" />
            Assign Service
          </Button>
        }
      >
        {allServices.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
              <Briefcase className="w-6 h-6 text-gray-300" />
            </div>
            <p className="text-sm font-medium text-gray-600">No services assigned</p>
            <p className="text-xs text-gray-400 mt-1 mb-4">
              Assign a service to start tracking fees and tasks
            </p>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setIsAssignOpen(true)}>
              <Plus className="w-4 h-4" /> Assign Service
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-50 bg-gray-50/40">
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-3">
                    Service
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-3">
                    Frequency
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-3">
                    Fee ($)
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-3">
                    Status
                  </th>
                  <th className="px-5 py-3 w-[80px]" />
                </tr>
              </thead>
              <tbody>
                {allServices.map((cs, i) => {
                  const fee =
                    cs.custom_fee != null
                      ? cs.custom_fee
                      : cs.service?.default_fee ?? null
                  const freqStyle =
                    cs.service?.frequency === 'monthly'
                      ? 'bg-indigo-50 text-indigo-700'
                      : cs.service?.frequency === 'yearly'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-50 text-slate-600'

                  return (
                    <tr
                      key={cs.id}
                      className={`group ${i < allServices.length - 1 ? 'border-b border-gray-50' : ''}`}
                    >
                      <td className="px-5 py-3.5 text-sm font-medium text-gray-900">
                        {cs.service?.name ?? (
                          <span className="text-gray-400 italic">Unknown service</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {cs.service ? (
                          <span className={`text-xs px-2 py-0.5 rounded font-medium ${freqStyle}`}>
                            {FREQUENCY_LABELS[cs.service.frequency] ?? cs.service.frequency}
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-right">
                        {fee != null ? (
                          <>
                            <span className="font-semibold text-gray-900">
                              ${fee.toLocaleString('en-US')}
                            </span>
                            {cs.custom_fee != null && (
                              <span className="text-xs text-indigo-500 ml-1.5 font-normal">
                                custom
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={cs.is_active ? 'success' : 'danger'}>
                          {cs.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        {cs.is_active && (
                          <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() =>
                                setEditFeeTarget({
                                  assignmentId: cs.id,
                                  serviceName: cs.service?.name ?? 'Service',
                                  defaultFee: cs.service?.default_fee ?? 0,
                                  currentCustomFee: cs.custom_fee,
                                })
                              }
                              className="p-1 rounded-md text-gray-300 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                              title="Edit fee"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() =>
                                setUnassignTarget({
                                  id: cs.id,
                                  name: cs.service?.name ?? 'this service',
                                })
                              }
                              className="p-1 rounded-md text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                              title="Remove service from client"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* ── Recent Time Entries ──────────────────────────────────────────── */}
      <Section title="Recent Time Entries">
        {timeLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-12 ml-auto" />
              </div>
            ))}
          </div>
        ) : timeEntries.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
              <Clock className="w-6 h-6 text-gray-300" />
            </div>
            <p className="text-sm font-medium text-gray-600">No time entries yet</p>
            <p className="text-xs text-gray-400 mt-1">
              Time logged for this client will appear here
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-50 bg-gray-50/40">
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-3">
                    Date
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-3">
                    Service
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-3">
                    Staff
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-3">
                    Duration
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-5 py-3">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody>
                {timeEntries.map((entry, i) => (
                  <tr
                    key={entry.id}
                    className={i < timeEntries.length - 1 ? 'border-b border-gray-50' : ''}
                  >
                    <td className="px-5 py-3.5 text-sm text-gray-600 whitespace-nowrap">
                      {formatDate(entry.date)}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-medium text-gray-900">
                      {entry.service?.name ?? (
                        <span className="text-gray-400 font-normal italic">Unknown</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-600">
                      {entry.profile?.full_name ?? (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {formatMinutes(entry.minutes)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-500 max-w-[200px]">
                      {entry.notes ? (
                        <span className="truncate block" title={entry.notes}>
                          {entry.notes}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* ── Edit Dialog ──────────────────────────────────────────────────── */}
      <EditClientDialog
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        clientId={client.id}
        initialValues={editInitialValues}
        profiles={profiles}
      />

      {/* ── Assign Service Dialog ────────────────────────────────────────── */}
      <AssignServiceDialog
        open={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        clientId={client.id}
        activeServices={activeServices}
        alreadyAssignedIds={alreadyAssignedIds}
      />

      {/* ── Edit Fee Dialog ───────────────────────────────────────────────── */}
      <EditFeeDialog
        target={editFeeTarget}
        onClose={() => setEditFeeTarget(null)}
        clientId={client.id}
      />

      {/* ── Confirm Unassign Dialog ───────────────────────────────────────── */}
      <Dialog open={!!unassignTarget} onOpenChange={(o) => !o && setUnassignTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Remove Service</DialogTitle>
            <DialogDescription>
              Remove <span className="font-medium text-gray-800">{unassignTarget?.name}</span> from{' '}
              <span className="font-medium text-gray-800">{client.business_name}</span>? This will
              stop fee and task tracking for this service.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setUnassignTarget(null)}
              disabled={unassignService.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={unassignService.isPending}
              onClick={() => {
                if (!unassignTarget) return
                unassignService.mutate(
                  { assignment_id: unassignTarget.id, client_id: client.id },
                  { onSuccess: () => setUnassignTarget(null) }
                )
              }}
            >
              {unassignService.isPending ? 'Removing…' : 'Remove Service'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Confirm Status Toggle ─────────────────────────────────────────── */}
      <Dialog open={isConfirmOpen} onOpenChange={(o) => !o && setIsConfirmOpen(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {client.is_active ? 'Deactivate Client' : 'Activate Client'}
            </DialogTitle>
            <DialogDescription>
              {client.is_active
                ? `"${client.business_name}" will be marked inactive and hidden from active workflows. You can reactivate at any time.`
                : `"${client.business_name}" will be marked active again.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsConfirmOpen(false)}
              disabled={toggleStatus.isPending}
            >
              Cancel
            </Button>
            <Button
              variant={client.is_active ? 'destructive' : 'default'}
              onClick={handleToggle}
              disabled={toggleStatus.isPending}
            >
              {toggleStatus.isPending
                ? 'Processing…'
                : client.is_active
                ? 'Deactivate'
                : 'Activate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
