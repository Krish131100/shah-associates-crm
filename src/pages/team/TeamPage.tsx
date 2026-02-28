import { useState } from 'react'
import { UserPlus, Shield, ShieldCheck } from 'lucide-react'
import { useTeam } from '@/hooks/useTeam'
import { useAuth } from '@/context/AuthContext'
import type { Profile } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

export default function TeamPage() {
  const { profile: currentProfile, isAdmin } = useAuth()
  const { team, isLoading, inviteMember, deactivateMember } = useTeam()

  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteFullName, setInviteFullName] = useState('')

  const [deactivateTarget, setDeactivateTarget] = useState<Profile | null>(null)

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    await inviteMember.mutateAsync({ email: inviteEmail, fullName: inviteFullName })
    setInviteOpen(false)
    setInviteEmail('')
    setInviteFullName('')
  }

  const handleDeactivate = async () => {
    if (!deactivateTarget) return
    await deactivateMember.mutateAsync(deactivateTarget.id)
    setDeactivateTarget(null)
  }

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-gray-900">Team</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your team members and their access
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setInviteOpen(true)} className="gap-2 shrink-0">
            <UserPlus className="h-4 w-4" />
            <span className="hidden sm:inline">Invite Member</span>
            <span className="sm:hidden">Invite</span>
          </Button>
        )}
      </div>

      {/* ── Role legend ── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 text-sm text-gray-500">
        <div className="flex items-center gap-1.5">
          <Shield className="h-4 w-4 text-indigo-600 shrink-0" />
          <span><span className="font-medium text-gray-700">Admin</span> — full access, can invite &amp; deactivate members</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-gray-400 shrink-0" />
          <span><span className="font-medium text-gray-700">Sub-Admin</span> — full access to all data, cannot manage team</span>
        </div>
      </div>

      {/* ── Members table ── */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Member
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Role
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Status
              </th>
              {isAdmin && (
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <tr key={i}>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-8 h-8 rounded-full" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-3 w-36" />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5"><Skeleton className="h-3.5 w-20" /></td>
                  <td className="px-4 py-3.5"><Skeleton className="h-5 w-14 rounded-full" /></td>
                  {isAdmin && <td className="px-4 py-3.5" />}
                </tr>
              ))
            ) : team.length === 0 ? (
              <tr>
                <td
                  colSpan={isAdmin ? 4 : 3}
                  className="px-4 py-12 text-center text-sm text-gray-400"
                >
                  No team members yet. Invite someone to get started.
                </td>
              </tr>
            ) : (
              team.map(member => {
                const isCurrentUser = member.id === currentProfile?.id
                return (
                  <tr key={member.id} className="hover:bg-gray-50/60 transition-colors">
                    {/* Member info */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                          <span className="text-xs font-bold text-indigo-700">
                            {member.full_name[0]?.toUpperCase() ?? '?'}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 leading-tight">
                            {member.full_name}
                            {isCurrentUser && (
                              <span className="ml-1.5 text-xs font-normal text-gray-400">(you)</span>
                            )}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">{member.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-4 py-3.5">
                      {member.role === 'admin' ? (
                        <div className="flex items-center gap-1.5">
                          <Shield className="h-3.5 w-3.5 text-indigo-600" />
                          <span className="text-sm font-medium text-indigo-700">Admin</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-gray-400" />
                          <span className="text-sm text-gray-600">Sub-Admin</span>
                        </div>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <Badge variant={member.is_active ? 'success' : 'danger'}>
                        {member.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>

                    {/* Actions (admin only) */}
                    {isAdmin && (
                      <td className="px-4 py-3.5 text-right">
                        {!isCurrentUser && member.is_active && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeactivateTarget(member)}
                            className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                          >
                            Deactivate
                          </Button>
                        )}
                        {!isCurrentUser && !member.is_active && (
                          <span className="text-xs text-gray-400">Deactivated</span>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* ── Invite Member dialog ── */}
      <Dialog open={inviteOpen} onOpenChange={open => {
        setInviteOpen(open)
        if (!open) { setInviteEmail(''); setInviteFullName('') }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>
              They'll receive an email invitation. Once accepted, they'll have Sub-Admin access.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleInvite} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-gray-700">
                Full Name
              </Label>
              <Input
                placeholder="Jane Smith"
                value={inviteFullName}
                onChange={e => setInviteFullName(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-gray-700">
                Email Address
              </Label>
              <Input
                type="email"
                placeholder="jane@example.com"
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                required
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={inviteMember.isPending}>
                {inviteMember.isPending ? 'Sending…' : 'Send Invite'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Deactivate confirmation dialog ── */}
      <Dialog open={!!deactivateTarget} onOpenChange={open => { if (!open) setDeactivateTarget(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Deactivate Member</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate{' '}
              <span className="font-medium text-gray-800">{deactivateTarget?.full_name}</span>?
              They will lose access to the system immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setDeactivateTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeactivate}
              disabled={deactivateMember.isPending}
            >
              {deactivateMember.isPending ? 'Deactivating…' : 'Deactivate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
