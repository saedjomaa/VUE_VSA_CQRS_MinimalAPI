<script setup lang="ts">
import PagePlaceholder from '@/components/PagePlaceholder.vue'

// The route has "props: true", so the router passes the :id part of the URL as this prop.
// The page doesn't need to read useRoute() itself.
defineProps<{ id: string }>()
</script>

<template>
  <PagePlaceholder title="Project details" :phase="41">
    <p>Project id from the URL: {{ id }}</p>
  </PagePlaceholder>
</template>
