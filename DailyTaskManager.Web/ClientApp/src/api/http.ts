import axios from 'axios'
import { toApiError } from './apiError'

/**
 * Where the access token comes from. The API client doesn't know about Pinia: the auth store (next phase)
 * calls setAccessTokenProvider() once, and from then on every request asks it for the current token.
 */
let getAccessToken: () => string | null = () => null

export function setAccessTokenProvider(provider: () => string | null): void {
  getAccessToken = provider
}

/**
 * The ONE axios instance of the app. Every API module (auth.ts, projects.ts, ...) uses it.
 * baseURL "/api" is relative: Vite's proxy in development, the same server after publish.
 */
export const http = axios.create({
  baseURL: '/api',
  timeout: 30_000,
  headers: { Accept: 'application/json' },
})

// Request interceptor: runs before EVERY request is sent.
// Adds "Authorization: Bearer <token>" when the user is logged in.
http.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor: runs on EVERY response. Success passes through unchanged;
// any failure is turned into our ApiError, so callers never deal with axios' own error shape.
http.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
)
