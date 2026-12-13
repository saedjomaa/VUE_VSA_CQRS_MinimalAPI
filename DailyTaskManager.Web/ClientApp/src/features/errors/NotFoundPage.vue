<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
  <section class="not-found">
    <h1>404</h1>
    <p>
      There is no page at <code>{{ route.fullPath }}</code
      >.
    </p>
    <RouterLink :to="{ name: 'dashboard' }">Back to the dashboard</RouterLink>
  </section>
</template>

<style scoped>
.not-found {
  padding-block: 4rem;
  text-align: center;
}

h1 {
  color: var(--color-heading);
  font-size: 4rem;
}

p {
  margin-block-end: 1rem;
  color: var(--color-text-muted);
}
</style>
