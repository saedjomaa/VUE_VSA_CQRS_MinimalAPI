import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi, type LoggedInUser, type LoginRequest, type LoginResult } from '@/api/auth'
import { setAccessTokenProvider, setSessionRefresher } from '@/api/http'

/**
 * The auth store: who is logged in, for the WHOLE app (every page and component reads the same store).
 * With Pinia we use storeToRefs. It works on the same idea as toRefs, but it takes only the state and the getters, and leaves the actions out.
 * Where the tokens live:
 *   - access token (15 minutes): only in this store, in memory. Not in localStorage, so a malicious script
 *     can't find it on disk. Lost on page reload, and that's fine:
 *   - refresh token (7 days): in an HttpOnly cookie that only the browser and the server see. On reload,
 *     restoreSession() exchanges it for a new access token.
 *
 * A "setup store": the same style as <script setup> and our composables.
 *   ref()      → state     (the data)
 *   computed() → getters   (values derived from the state)
 *   function   → actions   (what changes the state)
 * Everything returned at the end is public; everything else stays private to the store.
 */
export const useAuthStore = defineStore('auth', () => {
  // ---------- State ----------
  const accessToken = ref<string | null>(null)
  const user = ref<LoggedInUser | null>(null)

  // ---------- Getters ----------
  const isAuthenticated = computed(() => accessToken.value !== null && user.value !== null)
  const isAdmin = computed(() => user.value?.roles.includes('Admin') ?? false)

  // ---------- Private helpers ----------
  function applySession(result: LoginResult): void {
    accessToken.value = result.accessToken
    user.value = result.user
  }

  function clearSession(): void {
    accessToken.value = null
    user.value = null
  }

  // ---------- Actions ----------

  /** Logs in with email + password. Throws ApiError (e.g. 401 Auth.InvalidCredentials) so the form can show it. */
  async function login(request: LoginRequest): Promise<void> {
    applySession(await authApi.login(request))
  }

  /** Logs out: the server revokes the refresh cookie, and we forget the access token. */
  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } finally {
      // Even if the server can't be reached, this browser forgets the session.
      clearSession()
    }
  }

  // If 3 requests get 401 at the same moment, they must share ONE refresh, not start 3:
  // each refresh token works only once, so the 2nd and 3rd would fail. The running refresh is kept here.
  let refreshInProgress: Promise<boolean> | null = null

  /**
   * The browser's TABS share one cookie too. After a server restart they all reconnect at the same moment, and the
   * slower tab would be logged out. navigator.locks lets only one tab refresh at a time; the next one waits and then
   * sends the new cookie. (Like a named Mutex in C#, but between tabs.)
   */
  async function refreshInTurn(): Promise<LoginResult> {
    return navigator.locks.request('refresh-session', () => authApi.refresh())
  }

  /** Gets a new access token with the refresh cookie. True = renewed, false = the user must log in again. */
  function refreshSession(): Promise<boolean> {
    refreshInProgress ??= refreshInTurn()
      .then((result) => {
        applySession(result)
        return true
      })
      .catch(() => {
        clearSession()
        return false
      })
      .finally(() => {
        refreshInProgress = null
      })

    return refreshInProgress
  }

  /** Called once when the app starts (main.ts): still logged in from before the reload? */
  async function restoreSession(): Promise<void> {
    await refreshSession()
  }

  // ---------- Wiring to the API client ----------
  // Runs once, when the store is first used. The API client now reads the token from this store, and asks it
  // to refresh the session when a request answers 401.
  setAccessTokenProvider(() => accessToken.value)
  setSessionRefresher(refreshSession)

  return {
    accessToken,
    user,
    isAuthenticated,
    isAdmin,
    login,
    logout,
    refreshSession,
    restoreSession,
  }
})
