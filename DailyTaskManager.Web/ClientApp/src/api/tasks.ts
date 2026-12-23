import { http } from './http'
import type { Guid, IsoDateString, IsoDayString, PagedResponse } from './types'

/** Matches the C# enum TaskItemStatus (enums travel as strings). */
export type TaskItemStatus = 'Todo' | 'InProgress' | 'Done'

/** Matches the C# enum TaskPriority. */
export type TaskPriority = 'Low' | 'Medium' | 'High'

// ---------- Requests ----------

/** The part of GetTasksByProjectQuery the app uses today. The API also has filters and sorting. */
export interface TaskListQuery {
  page?: number
  pageSize?: number
}

// ---------- Responses ----------

/** Matches GetTasksByProjectTagResponse. */
export interface TaskTag {
  id: Guid
  name: string
  color: string
}

/** Matches GetTasksByProjectResponse (one row of the list). */
export interface TaskListItem {
  id: Guid
  title: string
  description: string | null
  status: TaskItemStatus
  priority: TaskPriority
  dueDate: IsoDayString | null
  isOverdue: boolean
  createdAtUtc: IsoDateString
  completedAtUtc: IsoDateString | null
  tags: TaskTag[]
  commentCount: number
  attachmentCount: number
}

// ---------- Calls ----------

export const tasksApi = {
  /** GET /api/projects/{projectId}/tasks → one page, by due date. Error: 404 for an unknown project. */
  async listByProject(
    projectId: Guid,
    query: TaskListQuery = {},
  ): Promise<PagedResponse<TaskListItem>> {
    const response = await http.get<PagedResponse<TaskListItem>>(`/projects/${projectId}/tasks`, {
      params: query,
    })
    return response.data
  },
}
