import { http } from './http'
import type { Guid, IsoDateString, IsoDayString, PagedResponse } from './types'

/** Matches the C# enum TaskItemStatus (enums travel as strings). */
export type TaskItemStatus = 'Todo' | 'InProgress' | 'Done'

/** Matches the C# enum TaskPriority. */
export type TaskPriority = 'Low' | 'Medium' | 'High'

// ---------- Requests ----------

/** The part of GetTasksByProjectQuery the app uses today. The API also has more filters and sorting. */
export interface TaskListQuery {
  page?: number
  pageSize?: number
}

/** Matches CreateTaskRequest and UpdateTaskRequest (same fields). The status is not here: it has its own call. */
export interface TaskInput {
  title: string
  description: string | null
  priority: TaskPriority
  dueDate: IsoDayString | null
  /** ALL the tags the task should have. In an update, a missing tag is removed from the task. */
  tagIds: Guid[]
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

/** Matches GetTaskByIdResponse: a row of the list plus its project. */
export interface TaskDetails extends TaskListItem {
  projectId: Guid
  projectName: string
}

/** Matches CreateTaskResponse. */
export interface CreatedTask extends Pick<
  TaskListItem,
  'id' | 'title' | 'description' | 'status' | 'priority' | 'dueDate' | 'createdAtUtc' | 'tags'
> {
  projectId: Guid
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

  /** GET /api/tasks/{id}. Error: 404 (unknown, or somebody else's). */
  async get(id: Guid): Promise<TaskDetails> {
    const response = await http.get<TaskDetails>(`/tasks/${id}`)
    return response.data
  },

  /** POST /api/projects/{projectId}/tasks → 201. A new task is always "Todo". Errors: 400 (fields), 404. */
  async create(projectId: Guid, input: TaskInput): Promise<CreatedTask> {
    const response = await http.post<CreatedTask>(`/projects/${projectId}/tasks`, input)
    return response.data
  },

  /** PUT /api/tasks/{id} → 204. Replaces every field of TaskInput. Errors: 400, 404. */
  async update(id: Guid, input: TaskInput): Promise<void> {
    await http.put(`/tasks/${id}`, input)
  },

  /** PATCH /api/tasks/{id}/status → 204. Changes only the status. Errors: 400, 404. */
  async changeStatus(id: Guid, status: TaskItemStatus): Promise<void> {
    await http.patch(`/tasks/${id}/status`, { status })
  },

  /** DELETE /api/tasks/{id} → 204. Deletes its comments and attachments too. Error: 404. */
  async remove(id: Guid): Promise<void> {
    await http.delete(`/tasks/${id}`)
  },
}
