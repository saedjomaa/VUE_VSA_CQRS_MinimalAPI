import axios from 'axios'

/**
 * The error body the API sends for every failure (ASP.NET Core ProblemDetails + our extensions).
 * Example: { status: 409, title: "Conflict", detail: "...", code: "Auth.EmailTaken", correlationId: "..." }
 */
export interface ProblemDetails {
  status: number
  title: string
  detail?: string
  /** Our stable error code, e.g. "Projects.NotFound". Check this in code, never the text. */
  code?: string
  /** Validation failures only (400): the messages of each field, e.g. { "name": ["Name is required."] }. */
  errors?: Record<string, string[]>
  /** The request's id in the server logs: show it to the user so they can report the problem. */
  correlationId?: string
}

/**
 * The ONE error type the rest of the Vue app ever sees from the API, whatever went wrong
 * (an HTTP error, no network, a timeout). Pages check `error.code` or `error.status`.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly title: string
  readonly detail?: string
  readonly errors: Record<string, string[]>
  readonly correlationId?: string

  constructor(problem: ProblemDetails & { code: string }) {
    super(problem.detail ?? problem.title)
    this.name = 'ApiError'
    this.status = problem.status
    this.code = problem.code
    this.title = problem.title
    this.detail = problem.detail
    this.errors = problem.errors ?? {}
    this.correlationId = problem.correlationId
  }

  /** True for a 400 with field errors (show them next to the form fields). */
  get isValidation(): boolean {
    return this.status === 400 && Object.keys(this.errors).length > 0
  }

  /** The first message for one form field, e.g. fieldError('name'). The case of the name doesn't matter. */
  fieldError(field: string): string | undefined {
    const key = Object.keys(this.errors).find((name) => name.toLowerCase() === field.toLowerCase())
    return key ? this.errors[key]?.[0] : undefined
  }
}

/** Turns anything axios (or our code) can throw into an ApiError. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }

  if (axios.isAxiosError(error)) {
    if (axios.isCancel(error)) {
      return new ApiError({
        status: 0,
        code: 'Request.Canceled',
        title: 'The request was canceled.',
      })
    }

    const response = error.response
    if (!response) {
      // No answer at all: the API is not running, the network is down, or the timeout passed.
      return new ApiError({
        status: 0,
        code: 'Network.Error',
        title: 'The server could not be reached.',
      })
    }

    // Our API always answers errors with ProblemDetails; anything else (e.g. a proxy's HTML page) has no code.
    const body =
      typeof response.data === 'object' && response.data !== null
        ? (response.data as Partial<ProblemDetails>)
        : {}

    return new ApiError({
      status: response.status,
      code: body.code ?? `Http.${response.status}`,
      title: body.title ?? response.statusText,
      detail: body.detail,
      errors: body.errors,
      correlationId: body.correlationId,
    })
  }

  return new ApiError({
    status: 0,
    code: 'Unexpected',
    title: error instanceof Error ? error.message : 'An unexpected error occurred.',
  })
}
