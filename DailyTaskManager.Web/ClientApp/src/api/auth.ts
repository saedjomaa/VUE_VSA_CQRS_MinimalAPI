import { http } from './http'
import type { Guid, IsoDateString } from './types'

// ---------- Requests (match the C# commands) ----------

/** Matches RegisterCommand. */
export interface RegisterRequest {
  fullName: string
  email: string
  password: string
}

/** Matches LoginCommand. */
export interface LoginRequest {
  email: string
  password: string
}

// ---------- Responses (match the C# response records) ----------

/** Matches RegisterResponse. */
export interface RegisteredUser {
  id: Guid
  fullName: string
  email: string
}

/** Matches LoginUserResponse. */
export interface LoggedInUser {
  id: Guid
  fullName: string
  email: string
  roles: string[]
}

/** Matches LoginResponse. */
export interface LoginResult {
  accessToken: string
  expiresAtUtc: IsoDateString
  user: LoggedInUser
}

/** Matches GetCurrentUserResponse. */
export interface CurrentUser {
  id: Guid
  fullName: string
  email: string
  createdAtUtc: IsoDateString
  roles: string[]
}

// ---------- Calls ----------

export const authApi = {
  /** POST /api/auth/register → 201. Errors: 400 (fields), 409 Auth.EmailTaken. */
  async register(request: RegisterRequest): Promise<RegisteredUser> {
    const response = await http.post<RegisteredUser>('/auth/register', request)
    return response.data
  },

  /** POST /api/auth/login → 200. Errors: 401 Auth.InvalidCredentials / Auth.LockedOut, 429 RateLimit.Exceeded. */
  async login(request: LoginRequest): Promise<LoginResult> {
    const response = await http.post<LoginResult>('/auth/login', request)
    return response.data
  },

  /** GET /api/auth/me → the logged-in user. Error: 401 without a valid token. */
  async me(): Promise<CurrentUser> {
    const response = await http.get<CurrentUser>('/auth/me')
    return response.data
  },
}
