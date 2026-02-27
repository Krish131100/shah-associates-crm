import type { FeeRecord } from '@/types'

export function useFees() {
  const fees: FeeRecord[] = []
  const isLoading = false
  return { fees, isLoading }
}
