import type { TimeEntry } from '@/types'

export function useTimeEntries() {
  const timeEntries: TimeEntry[] = []
  const isLoading = false
  return { timeEntries, isLoading }
}
