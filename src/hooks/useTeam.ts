import type { Profile } from '@/types'

export function useTeam() {
  const team: Profile[] = []
  const isLoading = false
  return { team, isLoading }
}
