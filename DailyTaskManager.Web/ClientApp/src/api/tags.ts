import { http } from './http'
import type { TaskTag } from './tasks'
import type { Guid } from './types'

/** Matches CreateTagCommand. */
export interface TagInput {
  name: string
  color: string
}

/** Matches GetTagsResponse: a tag plus how many of the user's tasks have it. */
export interface TagListItem extends TaskTag {
  taskCount: number
}

export const tagsApi = {
  /** GET /api/tags → ALL the user's tags, by name. A plain array: a short list needs no pages. */
  async list(): Promise<TagListItem[]> {
    const response = await http.get<TagListItem[]>('/tags')
    return response.data
  },

  /** POST /api/tags → 201. Errors: 400 (fields), 409 Tags.NameTaken. */
  async create(input: TagInput): Promise<TaskTag> {
    const response = await http.post<TaskTag>('/tags', input)
    return response.data
  },

  /** DELETE /api/tags/{id} → 204. The tag leaves its tasks; the tasks stay. Error: 404. */
  async remove(id: Guid): Promise<void> {
    await http.delete(`/tags/${id}`)
  },
}
