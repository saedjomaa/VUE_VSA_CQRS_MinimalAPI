import type { TaskItemStatus } from '@/api/tasks'

/** The text shown for each status. */
export const taskStatusLabels: Record<TaskItemStatus, string> = {
  Todo: 'To do',
  InProgress: 'In progress',
  Done: 'Done',
}
