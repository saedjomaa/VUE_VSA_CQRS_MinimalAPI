import { http } from './http'
import type { Guid, IsoDateString, PagedResponse } from './types'

// ---------- Requests ----------

/** The sort values the API accepts (GetProjectsQuery.SortOptions). "-" = descending. */
export type ProjectSort = 'name' | '-name' | 'createdAt' | '-createdAt'

/** Matches GetProjectsQuery (query string). Everything is optional; the API has defaults. */
export interface ProjectListQuery {
  search?: string
  sort?: ProjectSort
  includeArchived?: boolean
  page?: number
  pageSize?: number
}

/** Matches CreateProjectCommand and UpdateProjectRequest (same fields). */
export interface ProjectInput {
  name: string
  description?: string | null
  /** "#3b82f6"; empty or null = the default color. */
  color?: string | null
}

// ---------- Responses ----------

/** Matches GetProjectsResponse (one row of the list). */
export interface ProjectListItem {
  id: Guid
  name: string
  description: string | null
  color: string
  isArchived: boolean
  createdAtUtc: IsoDateString
  taskCount: number
}

/** Matches GetProjectByIdResponse. */
export interface ProjectDetails extends ProjectListItem {
  doneTaskCount: number
}

/** Matches CreateProjectResponse. */
export type CreatedProject = Omit<ProjectListItem, 'taskCount'>

// ---------- Calls ----------

export const projectsApi = {
  /** GET /api/projects → one page. Error: 400 for a bad sort/page/pageSize. */
  async list(query: ProjectListQuery = {}): Promise<PagedResponse<ProjectListItem>> {
    // axios turns `params` into the query string and skips undefined values.
    const response = await http.get<PagedResponse<ProjectListItem>>('/projects', { params: query })
    return response.data
  },

  /** GET /api/projects/{id}. Error: 404 Projects.NotFound (also for another user's project). */
  async get(id: Guid): Promise<ProjectDetails> {
    const response = await http.get<ProjectDetails>(`/projects/${id}`)
    return response.data
  },

  /** POST /api/projects → 201. Error: 400 (fields). */
  async create(input: ProjectInput): Promise<CreatedProject> {
    const response = await http.post<CreatedProject>('/projects', input)
    return response.data
  },

  /** PUT /api/projects/{id} → 204 (no body). Errors: 400, 404. */
  async update(id: Guid, input: ProjectInput): Promise<void> {
    await http.put(`/projects/${id}`, input)
  },

  /** POST /api/projects/{id}/archive → 204. */
  async archive(id: Guid): Promise<void> {
    await http.post(`/projects/${id}/archive`)
  },

  /** POST /api/projects/{id}/restore → 204. */
  async restore(id: Guid): Promise<void> {
    await http.post(`/projects/${id}/restore`)
  },

  /** DELETE /api/projects/{id} → 204. Deletes its tasks, comments and attachments too. */
  async remove(id: Guid): Promise<void> {
    await http.delete(`/projects/${id}`)
  },
}
