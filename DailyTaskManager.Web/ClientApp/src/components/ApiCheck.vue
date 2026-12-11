<script setup lang="ts">
// TEMPORARY demo (phases 32–33): useApi + the auth store. Removed when the real pages arrive
// (the real login page is phase 35).
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { serverApi } from '@/api/server'
import { projectsApi } from '@/api/projects'
import { toApiError } from '@/api/apiError'
import { useApi } from '@/composables/useApi'
import { useAuthStore } from '@/stores/auth'

// Runs at once (immediate), and again on every click of "Refresh".
const serverTime = useApi(serverApi.getTime, { immediate: true })

// Needs a login: 401 when logged out, the list when logged in.
const projects = useApi(projectsApi.list)

// ---------- The auth store ----------
const auth = useAuthStore()

// storeToRefs: takes the STATE and GETTERS out of the store as refs, so they stay reactive.
// (const { user } = auth would copy the value ONCE, and the page would never see the change at login.)
// Actions are plain functions: take them from the store itself.
const { user, isAuthenticated } = storeToRefs(auth)
const { login, logout } = auth

const email = ref('')
const password = ref('')
const loginError = ref<string | null>(null)

async function submitLogin(): Promise<void> {
  loginError.value = null
  try {
    await login({ email: email.value, password: password.value })
    password.value = ''
  } catch (error) {
    loginError.value = toApiError(error).title
  }
}

async function submitLogout(): Promise<void> {
  await logout()
  projects.reset()
}
</script>

<template>
  <section class="api-check">
    <h2>API check</h2>

    <div class="row">
      <button type="button" :disabled="serverTime.isLoading.value" @click="serverTime.execute()">
        {{ serverTime.isLoading.value ? 'Loading…' : 'Refresh server time' }}
      </button>
      <span v-if="serverTime.data.value">
        {{ new Date(serverTime.data.value.utcNow).toLocaleString() }}
        ({{ serverTime.data.value.timeZone }})
      </span>
      <span v-else-if="serverTime.error.value" class="error">{{
        serverTime.error.value.title
      }}</span>
    </div>

    <div v-if="isAuthenticated" class="row">
      <span
        >Logged in as <strong>{{ user?.fullName }}</strong> ({{ user?.email }})</span
      >
      <button type="button" @click="submitLogout">Log out</button>
    </div>
    <form v-else class="row" @submit.prevent="submitLogin">
      <input v-model="email" type="email" placeholder="Email" autocomplete="username" required />
      <input
        v-model="password"
        type="password"
        placeholder="Password"
        autocomplete="current-password"
        required
      />
      <button type="submit">Log in</button>
      <span v-if="loginError" class="error">{{ loginError }}</span>
    </form>

    <div class="row">
      <button
        type="button"
        :disabled="projects.isLoading.value"
        @click="projects.execute({ pageSize: 5 })"
      >
        Load my projects
      </button>
      <span v-if="projects.error.value" class="error">
        {{ projects.error.value.status }} · {{ projects.error.value.code }}
      </span>
      <span v-else-if="projects.data.value">
        {{ projects.data.value.totalCount }} projects:
        {{ projects.data.value.items.map((project) => project.name).join(', ') }}
      </span>
    </div>
  </section>
</template>

<style scoped>
.api-check {
  margin-block-end: 2rem;
  padding: 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background-soft);
  box-shadow: var(--shadow);
}

h2 {
  color: var(--color-heading);
  margin-block-end: 0.5rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-block: 0.5rem;
}

input {
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background);
  color: var(--color-text);
}

button {
  padding: 0.25rem 0.75rem;
  border: 0;
  border-radius: var(--radius);
  background: var(--color-primary);
  color: var(--color-on-primary);
  cursor: pointer;
}

button:disabled {
  opacity: 0.6;
  cursor: wait;
}

.error {
  color: var(--color-danger);
}
</style>
