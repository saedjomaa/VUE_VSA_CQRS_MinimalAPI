<script setup lang="ts">
// TEMPORARY demo of useApi (phase 32): one public call that succeeds and one protected call that fails with 401.
// Removed when the real pages arrive.
import { serverApi } from '@/api/server'
import { projectsApi } from '@/api/projects'
import { useApi } from '@/composables/useApi'

// Runs at once (immediate), and again on every click of "Refresh".
const serverTime = useApi(serverApi.getTime, { immediate: true })

// Not logged in yet (no token until the auth store, next phase): the API answers 401.
const projects = useApi(projectsApi.list)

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

    <div class="row">
      <button
        type="button"
        :disabled="projects.isLoading.value"
        @click="projects.execute({ pageSize: 5 })"
      >
        Load my projects (no token)
      </button>
      <span v-if="projects.error.value" class="error">
        {{ projects.error.value.status }} · {{ projects.error.value.code }}
      </span>
      <span v-else-if="projects.data.value">{{ projects.data.value.totalCount }} projects</span>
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
  align-items: center;
  gap: 0.75rem;
  margin-block: 0.5rem;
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
