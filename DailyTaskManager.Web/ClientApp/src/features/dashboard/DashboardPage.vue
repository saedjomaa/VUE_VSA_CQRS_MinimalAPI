<script setup lang="ts">
/** / — the home page. The title is shown at once; the numbers come a moment later, inside <Suspense>. */
import { defineAsyncComponent } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'

const { user } = storeToRefs(useAuthStore())

// An ASYNC component: its code is in a file of its own, downloaded when it is first drawn.
// The same idea as "() => import(...)" in the router, but for a part of a page.
const DashboardStats = defineAsyncComponent(() => import('./DashboardStats.vue'))
</script>

<template>
  <h1>Dashboard</h1>
  <p class="muted">Welcome, {{ user?.fullName }}.</p>

  <!-- Suspense shows "fallback" while anything inside it is still waiting, and then swaps to the real content.
       Here it waits for two things: the CODE of DashboardStats, and the "await" inside it (its DATA). -->
  <Suspense>
    <DashboardStats />
    <template #fallback>
      <p class="muted" role="status">Loading your numbers…</p>
    </template>
  </Suspense>
</template>

<style scoped>
h1 {
  color: var(--color-heading);
  font-size: 1.5rem;
}

.muted {
  margin-block-end: 1.5rem;
  color: var(--color-text-muted);
}
</style>
