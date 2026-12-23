import type { TaskItemStatus } from '@/api/tasks'

/** The statuses in the order of the Kanban columns. */
export const taskStatuses: TaskItemStatus[] = ['Todo', 'InProgress', 'Done']

/** The text shown for each status. */
export const taskStatusLabels: Record<TaskItemStatus, string> = {
  Todo: 'To do',
  InProgress: 'In progress',
  Done: 'Done',
}
