import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  Users,
  UserCheck,
  UserX,
  Building2,
  ChevronRight,
  Edit2,
  PowerOff,
  Power,
  Check,
} from 'lucide-react'
import {
  useClients,
  useActiveProfiles,
  useCreateClient,
  useUpdateClient,
  useToggleClientStatus,
  type ClientWithManager,
  type ClientInput,
} from '@/hooks/useClients'
import { useActiveServices, useBulkAssignServices } from '@/hooks/useServices'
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

// ─── Types ────────────────────────────────────────────────────────────────────

type StatusFilter = 'all' | 'active' | 'inactive'

interface FormState {
  business_name: string
  client_code: string
  contact_person: string
  account_manager_id: string
}

const EMPTY_FORM: FormState = {
  business_name: '',
  client_code: '',
  contact_person: '',
  account_manager_id: '',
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

// ─── Skeleton rows ────────────────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <div className="p-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5 border-b border-gray-50 last:border-0">
          <Skeleton className="h-4 w-16 rounded" />
          <div className="flex items-center gap-2.5 flex-1">
            <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
            <Skeleton className="h-4 w-44" />
          </div>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-5 w-14 rounded-full" />
          <Skeleton className="h-4 w-4 ml-auto" />
        </div>
      ))}
    </div>
  )
}

// ─── Empty state ──────────────────────────────────────────────────────────────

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
        <Building2 className="w-7 h-7 text-gray-300" />
      </div>
      {hasFilter ? (
        <>
          <p className="font-semibold text-gray-700">No clients match your search</p>
          <p className="text-sm text-gray-400 mt-1">Try adjusting your search or filter</p>
        </>
      ) : (
        <>
          <p className="font-semibold text-gray-700">No clients yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-5">Add your first client to get started</p>
          <Button onClick={onAddClick} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" /> Add Client
          </Button>
        </>
      )}
    </div>
  )
}

// ─── Table Row ────────────────────────────────────────────────────────────────

function ClientRow({
  client,
  isLast,
  onNavigate,
  onEdit,
  onToggle,
}: {
  client: ClientWithManager
  isLast: boolean
  onNavigate: () => void
  onEdit: (e: React.MouseEvent) => void
  onToggle: (e: React.MouseEvent) => void
}) {
  const initial = client.business_name.charAt(0).toUpperCase()

  return (
    <tr
      className={`group hover:bg-indigo-50/50 cursor-pointer transition-colors duration-100 ${
        !isLast ? 'border-b border-gray-50' : ''
      }`}
      onClick={onNavigate}
    >
      {/* Code */}
      <td className="px-4 py-3.5 w-[110px]">
        <span className="font-mono text-xs font-semibold bg-gray-100 group-hover:bg-white text-gray-700 px-2 py-1 rounded transition-colors">
          {client.client_code}
        </span>
      </td>

      {/* Business Name */}
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 text-xs font-bold text-indigo-700">
            {initial}
          </div>
          <span className="font-medium text-gray-900 text-sm">{client.business_name}</span>
        </div>
      </td>

      {/* Contact */}
      <td className="px-4 py-3.5 text-sm text-gray-600">
        {client.contact_person || <span className="text-gray-300">—</span>}
      </td>

      {/* Account Manager */}
      <td className="px-4 py-3.5 text-sm text-gray-600">
        {client.account_manager?.full_name ||
          client.account_manager?.email || (
            <span className="text-gray-300">—</span>
          )}
      </td>

      {/* Status */}
      <td className="px-4 py-3.5">
        <Badge variant={client.is_active ? 'success' : 'danger'}>
          {client.is_active ? 'Active' : 'Inactive'}
        </Badge>
      </td>

      {/* Actions */}
      <td className="px-4 py-3.5 w-[80px]">
        <div className="flex items-center justify-end gap-0.5">
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={onEdit}
              className="p-1.5 rounded-md hover:bg-indigo-100 text-gray-400 hover:text-indigo-700 transition-colors"
              title="Edit client"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onToggle}
              className={`p-1.5 rounded-md transition-colors text-gray-400 ${
                client.is_active
                  ? 'hover:bg-red-50 hover:text-red-600'
                  : 'hover:bg-green-50 hover:text-green-600'
              }`}
              title={client.is_active ? 'Deactivate client' : 'Activate client'}
            >
              {client.is_active ? (
                <PowerOff className="w-3.5 h-3.5" />
              ) : (
                <Power className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-200 group-hover:text-indigo-400 transition-colors ml-0.5" />
        </div>
      </td>
    </tr>
  )
}

// ─── Form Dialog ──────────────────────────────────────────────────────────────

function ClientFormDialog({
  open,
  onClose,
  editingClient,
  profiles,
}: {
  open: boolean
  onClose: () => void
  editingClient: ClientWithManager | null
  profiles: { id: string; full_name: string; email: string }[]
}) {
  const createClient = useCreateClient()
  const updateClient = useUpdateClient()
  const bulkAssign = useBulkAssignServices()
  const { data: activeServices = [] } = useActiveServices()

  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<FormState>>({})
  const [selectedServiceIds, setSelectedServiceIds] = useState<Set<string>>(new Set())

  const syncForm = (client: ClientWithManager | null) => {
    if (client) {
      setForm({
        business_name: client.business_name,
        client_code: client.client_code,
        contact_person: client.contact_person || '',
        account_manager_id: client.account_manager_id || '',
      })
    } else {
      setForm(EMPTY_FORM)
    }
    setErrors({})
  }

  const [lastOpen, setLastOpen] = useState(false)
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      syncForm(editingClient)
      setSelectedServiceIds(new Set())
    }
  }

  function validate(): boolean {
    const e: Partial<FormState> = {}
    if (!form.business_name.trim()) e.business_name = 'Business name is required'
    if (!form.client_code.trim()) {
      e.client_code = 'Client code is required'
    } else if (!/^[A-Za-z0-9_-]+$/.test(form.client_code.trim())) {
      e.client_code = 'Only letters, numbers, hyphens, and underscores'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function toggleService(id: string) {
    setSelectedServiceIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    if (selectedServiceIds.size === activeServices.length) {
      setSelectedServiceIds(new Set())
    } else {
      setSelectedServiceIds(new Set(activeServices.map((s) => s.id)))
    }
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

    if (editingClient) {
      updateClient.mutate({ id: editingClient.id, ...input }, { onSuccess: onClose })
    } else {
      createClient.mutate(input, {
        onSuccess: (newClient) => {
          if (selectedServiceIds.size > 0) {
            bulkAssign.mutate(
              { client_id: newClient.id, service_ids: [...selectedServiceIds] },
              { onSuccess: onClose }
            )
          } else {
            onClose()
          }
        },
      })
    }
  }

  const isPending = createClient.isPending || updateClient.isPending || bulkAssign.isPending
  const isEditing = !!editingClient
  const allSelected = activeServices.length > 0 && selectedServiceIds.size === activeServices.length

  const showServices = !isEditing && activeServices.length > 0

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={showServices ? 'sm:max-w-2xl' : 'sm:max-w-md'}>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Client' : 'Add New Client'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the client information below.'
              : 'Fill in the details and optionally assign services.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="pt-1">
          <div className={showServices ? 'grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0' : 'space-y-4'}>

            {/* ── Left column: client fields ─────────────────────────── */}
            <div className="space-y-4">
              {/* Business Name */}
              <div className="space-y-1.5">
                <Label htmlFor="cf_business_name">
                  Business Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cf_business_name"
                  placeholder="e.g. ABC Enterprises Pvt. Ltd."
                  value={form.business_name}
                  onChange={(e) => setForm((f) => ({ ...f, business_name: e.target.value }))}
                  className={errors.business_name ? 'border-red-400 focus-visible:ring-red-300' : ''}
                />
                {errors.business_name && (
                  <p className="text-xs text-red-500">{errors.business_name}</p>
                )}
              </div>

              {/* Client Code */}
              <div className="space-y-1.5">
                <Label htmlFor="cf_client_code">
                  Client Code <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cf_client_code"
                  placeholder="e.g. ABC001"
                  value={form.client_code}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, client_code: e.target.value.toUpperCase() }))
                  }
                  className={`font-mono ${errors.client_code ? 'border-red-400 focus-visible:ring-red-300' : ''}`}
                />
                {errors.client_code ? (
                  <p className="text-xs text-red-500">{errors.client_code}</p>
                ) : (
                  <p className="text-xs text-gray-400">Letters, numbers, hyphens only.</p>
                )}
              </div>

              {/* Contact Person */}
              <div className="space-y-1.5">
                <Label htmlFor="cf_contact_person">Contact Person</Label>
                <Input
                  id="cf_contact_person"
                  placeholder="e.g. Rajesh Shah"
                  value={form.contact_person}
                  onChange={(e) => setForm((f) => ({ ...f, contact_person: e.target.value }))}
                />
              </div>

              {/* Account Manager */}
              <div className="space-y-1.5">
                <Label htmlFor="cf_account_manager">Account Manager</Label>
                <Select
                  value={form.account_manager_id || '__none__'}
                  onValueChange={(v) =>
                    setForm((f) => ({
                      ...f,
                      account_manager_id: v === '__none__' ? '' : v,
                    }))
                  }
                >
                  <SelectTrigger id="cf_account_manager">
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
            </div>

            {/* ── Right column: services ─────────────────────────────── */}
            {showServices && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label>
                    Assign Services{' '}
                    <span className="text-gray-400 font-normal text-xs">(optional)</span>
                  </Label>
                  <button
                    type="button"
                    onClick={toggleAll}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
                  >
                    {allSelected ? 'Deselect all' : 'Select all'}
                  </button>
                </div>
                <div className="border border-gray-200 rounded-lg overflow-y-auto flex-1 min-h-[180px]">
                  {activeServices.map((s, i) => {
                    const checked = selectedServiceIds.has(s.id)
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
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors ${
                          i < activeServices.length - 1 ? 'border-b border-gray-100' : ''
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
                      </button>
                    )
                  })}
                </div>
                {selectedServiceIds.size > 0 ? (
                  <p className="text-xs text-indigo-600 font-medium">
                    {selectedServiceIds.size} service{selectedServiceIds.size !== 1 ? 's' : ''} selected
                  </p>
                ) : (
                  <p className="text-xs text-gray-400">Check services to assign on creation.</p>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="pt-5">
            <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? isEditing
                  ? 'Saving…'
                  : 'Adding…'
                : isEditing
                ? 'Save Changes'
                : 'Add Client'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Confirm Dialog ───────────────────────────────────────────────────────────

function ConfirmToggleDialog({
  client,
  onClose,
}: {
  client: ClientWithManager | null
  onClose: () => void
}) {
  const toggleStatus = useToggleClientStatus()

  function handleConfirm() {
    if (!client) return
    toggleStatus.mutate({ id: client.id, is_active: !client.is_active }, { onSuccess: onClose })
  }

  return (
    <Dialog open={!!client} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {client?.is_active ? 'Deactivate Client' : 'Activate Client'}
          </DialogTitle>
          <DialogDescription>
            {client?.is_active
              ? `"${client?.business_name}" will be marked inactive and hidden from active workflows. You can reactivate at any time.`
              : `"${client?.business_name}" will be marked active again.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={toggleStatus.isPending}>
            Cancel
          </Button>
          <Button
            variant={client?.is_active ? 'destructive' : 'default'}
            onClick={handleConfirm}
            disabled={toggleStatus.isPending}
          >
            {toggleStatus.isPending
              ? 'Processing…'
              : client?.is_active
              ? 'Deactivate'
              : 'Activate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ClientsPage() {
  const navigate = useNavigate()
  const { data: clients = [], isLoading } = useClients()
  const { data: profiles = [] } = useActiveProfiles()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<ClientWithManager | null>(null)
  const [confirmClient, setConfirmClient] = useState<ClientWithManager | null>(null)

  // Stats
  const totalCount = clients.length
  const activeCount = clients.filter((c) => c.is_active).length
  const inactiveCount = clients.filter((c) => !c.is_active).length

  // Filtered list
  const filtered = useMemo(() => {
    return clients.filter((c) => {
      const statusMatch =
        statusFilter === 'all' ||
        (statusFilter === 'active' && c.is_active) ||
        (statusFilter === 'inactive' && !c.is_active)
      if (!statusMatch) return false

      const q = search.toLowerCase().trim()
      if (!q) return true

      return (
        c.business_name.toLowerCase().includes(q) ||
        c.client_code.toLowerCase().includes(q) ||
        (c.contact_person || '').toLowerCase().includes(q) ||
        (c.account_manager?.full_name || '').toLowerCase().includes(q)
      )
    })
  }, [clients, search, statusFilter])

  function openAddForm() {
    setEditingClient(null)
    setIsFormOpen(true)
  }

  function openEditForm(client: ClientWithManager, e: React.MouseEvent) {
    e.stopPropagation()
    setEditingClient(client)
    setIsFormOpen(true)
  }

  function openConfirm(client: ClientWithManager, e: React.MouseEvent) {
    e.stopPropagation()
    setConfirmClient(client)
  }

  return (
    <div className="space-y-6">
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">Clients</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your client portfolio</p>
        </div>
        <Button onClick={openAddForm} className="gap-2 flex-shrink-0">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Client</span>
          <span className="sm:hidden">Add</span>
        </Button>
      </div>

      {/* ── Stats ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={Users}
          label="Total Clients"
          value={totalCount}
          iconBg="bg-indigo-50"
          iconColor="text-indigo-600"
        />
        <StatCard
          icon={UserCheck}
          label="Active"
          value={activeCount}
          iconBg="bg-green-50"
          iconColor="text-green-600"
        />
        <StatCard
          icon={UserX}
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
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <Input
              placeholder="Search clients…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>

          {/* Status filter pill */}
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
          <EmptyState
            search={search}
            statusFilter={statusFilter}
            onAddClick={openAddForm}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3">
                    Code
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3">
                    Business Name
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3">
                    Contact Person
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3">
                    Account Manager
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3">
                    Status
                  </th>
                  <th className="px-4 py-3 w-[80px]" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((client, idx) => (
                  <ClientRow
                    key={client.id}
                    client={client}
                    isLast={idx === filtered.length - 1}
                    onNavigate={() => navigate(`/clients/${client.id}`)}
                    onEdit={(e) => openEditForm(client, e)}
                    onToggle={(e) => openConfirm(client, e)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Dialogs ───────────────────────────────────────────────────────── */}
      <ClientFormDialog
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        editingClient={editingClient}
        profiles={profiles}
      />

      <ConfirmToggleDialog
        client={confirmClient}
        onClose={() => setConfirmClient(null)}
      />
    </div>
  )
}
