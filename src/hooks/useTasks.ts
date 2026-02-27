import type { TaskRecord } from '@/types'

export function useTasks() {
  const tasks: TaskRecord[] = []
  const isLoading = false
  return { tasks, isLoading }
}
