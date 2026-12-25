import { http } from './http'
import type { Guid, IsoDateString, PagedResponse } from './types'

/** Same as Attachment.MaximumSizeBytes in C#: 10 MB. */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024

/** The query string of GetAttachmentsQuery. */
export interface AttachmentListQuery {
  page?: number
  pageSize?: number
}

/** Matches GetAttachmentsResponse: the details of a file, not the file itself. */
export interface AttachmentItem {
  id: Guid
  fileName: string
  contentType: string
  sizeBytes: number
  uploadedAtUtc: IsoDateString
}

/** Matches UploadAttachmentResponse. */
export interface UploadedAttachment extends AttachmentItem {
  taskId: Guid
}

export const attachmentsApi = {
  /** GET /api/tasks/{taskId}/attachments → one page, newest first. Error: 404 for an unknown task. */
  async listByTask(
    taskId: Guid,
    query: AttachmentListQuery = {},
  ): Promise<PagedResponse<AttachmentItem>> {
    const response = await http.get<PagedResponse<AttachmentItem>>(`/tasks/${taskId}/attachments`, {
      params: query,
    })
    return response.data
  },

  /**
   * POST /api/tasks/{taskId}/attachments → 201. Errors: 400 (empty, too large, name), 404, 413.
   * onProgress gets how much is sent so far, from 0 to 1.
   */
  async upload(
    taskId: Guid,
    file: File,
    onProgress: (sent: number) => void,
  ): Promise<UploadedAttachment> {
    // JSON can't carry a file. FormData is what a normal HTML form with a file sends (multipart/form-data).
    const body = new FormData()
    body.append('file', file) // "file" = the name of the IFormFile parameter in C#

    // No Content-Type here: the browser writes it itself, because it must contain a separator that it invents.
    const response = await http.post<UploadedAttachment>(`/tasks/${taskId}/attachments`, body, {
      timeout: 0, // a big file on a slow network may need more than our normal 30 seconds
      onUploadProgress: (event) => onProgress(event.progress ?? 0),
    })
    return response.data
  },

  /**
   * GET /api/attachments/{id}/download → the file as a Blob (raw bytes in memory).
   * Error: 404. Its text can't be read: with responseType "blob" the error body arrives as bytes too.
   */
  async download(id: Guid): Promise<Blob> {
    const response = await http.get<Blob>(`/attachments/${id}/download`, {
      responseType: 'blob',
      timeout: 0,
    })
    return response.data
  },

  /** DELETE /api/attachments/{id} → 204. Error: 404. */
  async remove(id: Guid): Promise<void> {
    await http.delete(`/attachments/${id}`)
  },
}
