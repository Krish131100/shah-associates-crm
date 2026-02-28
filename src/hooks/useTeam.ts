import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { supabase } from '@/supabase'
import type { Profile } from '@/types'

export function useTeam() {
  const queryClient = useQueryClient()

  const { data: team = [], isLoading } = useQuery<Profile[]>({
    queryKey: ['team'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true })
      if (error) throw error
      return data ?? []
    },
  })

  const inviteMember = useMutation({
    mutationFn: async ({ email, fullName }: { email: string; fullName: string }) => {
      const { error } = await supabase.functions.invoke('invite-user', {
        body: {
          email,
          full_name: fullName,
          redirectTo: window.location.origin,
        },
      })
      if (error) throw new Error(error.message)
    },
    onSuccess: (_data, variables) => {
      toast.success(`Invite sent to ${variables.email}`)
      queryClient.invalidateQueries({ queryKey: ['team'] })
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to send invite')
    },
  })

  const deactivateMember = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: false })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Member deactivated successfully')
      queryClient.invalidateQueries({ queryKey: ['team'] })
    },
    onError: () => {
      toast.error('Failed to deactivate member')
    },
  })

  return { team, isLoading, inviteMember, deactivateMember }
}
