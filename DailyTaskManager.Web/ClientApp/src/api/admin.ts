import { http } from './http'
import type { Guid, IsoDateString } from './types'

/** Matches GetUsersResponse: the account only, never the user's projects or tasks. */
export interface UserListItem {
  id: Guid
  fullName: string
  email: string
  createdAtUtc: IsoDateString
  isLockedOut: boolean
  /** null = not locked. */
  lockoutEndUtc: IsoDateString | null
  roles: string[]
}

/** Every call here needs the Admin role. Without it the API answers 403, whatever the Vue app shows. */
export const adminApi = {
  /** GET /api/admin/users → all users, oldest account first (not paged). */
  async listUsers(): Promise<UserListItem[]> {
    const response = await http.get<UserListItem[]>('/admin/users')
    return response.data
  },

  /** POST /api/admin/users/{id}/unlock → 204, also when the user was not locked. Error: 404 (unknown id). */
  async unlock(id: Guid): Promise<void> {
    await http.post(`/admin/users/${id}/unlock`)
  },
}
