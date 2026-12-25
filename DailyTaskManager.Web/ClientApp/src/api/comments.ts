import { http } from './http'
import type { Guid, IsoDateString, PagedResponse } from './types'

/** The query string of GetCommentsQuery. */
export interface CommentListQuery {
  page?: number
  pageSize?: number
}

/** Matches GetCommentsAuthorResponse. */
export interface CommentAuthor {
  id: Guid
  fullName: string
}

/** Matches GetCommentsResponse. */
export interface CommentItem {
  id: Guid
  text: string
  createdAtUtc: IsoDateString
  author: CommentAuthor
  /** The server decides who may delete (only the author); the app just shows or hides the button. */
  canDelete: boolean
}

/** Matches AddCommentResponse. */
export interface AddedComment extends Omit<CommentItem, 'canDelete'> {
  taskId: Guid
}

export const commentsApi = {
  /** GET /api/tasks/{taskId}/comments → one page, oldest first. Error: 404 for an unknown task. */
  async listByTask(
    taskId: Guid,
    query: CommentListQuery = {},
  ): Promise<PagedResponse<CommentItem>> {
    const response = await http.get<PagedResponse<CommentItem>>(`/tasks/${taskId}/comments`, {
      params: query,
    })
    return response.data
  },

  /** POST /api/tasks/{taskId}/comments → 201. The author is the logged-in user. Errors: 400 (text), 404. */
  async add(taskId: Guid, text: string): Promise<AddedComment> {
    const response = await http.post<AddedComment>(`/tasks/${taskId}/comments`, { text })
    return response.data
  },

  /** DELETE /api/comments/{id} → 204. Error: 404 (unknown, or somebody else's). */
  async remove(id: Guid): Promise<void> {
    await http.delete(`/comments/${id}`)
  },
}
