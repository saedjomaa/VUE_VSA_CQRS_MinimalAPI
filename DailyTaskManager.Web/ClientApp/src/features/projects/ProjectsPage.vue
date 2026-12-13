<script setup lang="ts">
import PagePlaceholder from '@/components/PagePlaceholder.vue'
</script>

<template>
  <PagePlaceholder title="Projects" :phase="40">
    <!-- Example links, to try the :id route. -->
    <p>
      Try:
      <RouterLink :to="{ name: 'project-details', params: { id: 'example-id' } }"
        >a project</RouterLink
      >
    </p>
  </PagePlaceholder>
</template>
