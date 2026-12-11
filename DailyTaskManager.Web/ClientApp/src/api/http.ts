import axios, { type InternalAxiosRequestConfig } from 'axios'
import { toApiError } from './apiError'

/**
 * Where the access token comes from. The API client doesn't know about Pinia: the auth store calls
 * setAccessTokenProvider() once, and from then on every request asks it for the current token.
 */
let getAccessToken: () => string | null = () => null

export function setAccessTokenProvider(provider: () => string | null): void {
  getAccessToken = provider
}

/**
 * Who can get a new access token when the API answers 401 (the auth store's refreshSession).
 * It resolves to true when the session was renewed, false when the user must log in again.
 */
let refreshSession: (() => Promise<boolean>) | null = null

export function setSessionRefresher(refresher: () => Promise<boolean>): void {
  refreshSession = refresher
}

/**
 * The ONE axios instance of the app. Every API module (auth.ts, projects.ts, ...) uses it.
 * baseURL "/api" is relative: Vite's proxy in development, the same server after publish.
 * Same origin, so the browser sends the refresh cookie (Path=/api/auth) by itself.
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

/** Our own mark on a request config: "this request was already retried once after a refresh". */
interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retriedAfterRefresh?: boolean
}

/** These calls must never trigger a refresh-and-retry (a refresh of a refresh would loop forever). */
const authEndpoints = ['/auth/login', '/auth/refresh', '/auth/logout', '/auth/register']

// Response interceptor: runs on EVERY response. Success passes through unchanged.
// On 401 (the 15-minute access token expired): renew the session ONCE with the refresh cookie, then send the
// same request again with the new token. The page never notices. Any other failure becomes an ApiError.
http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const config = axios.isAxiosError(error)
      ? (error.config as RetriableRequestConfig | undefined)
      : undefined

    const canRetry =
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      config !== undefined &&
      !config._retriedAfterRefresh &&
      !authEndpoints.some((url) => config.url?.startsWith(url)) &&
      refreshSession !== null

    if (canRetry) {
      config._retriedAfterRefresh = true
      if (await refreshSession!()) {
        // The request interceptor runs again and puts the NEW token in the header.
        return http(config)
      }
    }

    return Promise.reject(toApiError(error))
  },
)
