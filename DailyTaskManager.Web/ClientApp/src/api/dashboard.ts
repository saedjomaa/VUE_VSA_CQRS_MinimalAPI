import { http } from './http'
import type { Guid, IsoDateString } from './types'

/** Matches GetDashboardStatsProjectProgress: one active project. */
export interface ProjectProgress {
  id: Guid
  name: string
  color: string
  taskCount: number
  doneTaskCount: number
}

/** Matches GetDashboardStatsResponse. The task numbers count only active (not archived) projects. */
export interface DashboardStats {
  projects: { active: number; archived: number }
  tasks: {
    total: number
    todo: number
    inProgress: number
    done: number
    overdue: number
    dueToday: number
    dueNext7Days: number
    completedLast7Days: number
  }
  /** Only the tasks that are not done. */
  openTasksByPriority: { low: number; medium: number; high: number }
  projectProgress: ProjectProgress[]
  /** The server keeps the numbers for 30 seconds: this is when they were counted. */
  generatedAtUtc: IsoDateString
}

export const dashboardApi = {
  /** GET /api/dashboard/stats → all the numbers of the dashboard in one answer. */
  async stats(): Promise<DashboardStats> {
    const response = await http.get<DashboardStats>('/dashboard/stats')
    return response.data
  },
}
