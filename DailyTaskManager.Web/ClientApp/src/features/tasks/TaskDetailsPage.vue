<script setup lang="ts">
import PagePlaceholder from '@/components/PagePlaceholder.vue'

defineProps<{ id: string }>()
</script>

<template>
  <PagePlaceholder title="Task details" :phase="44">
    <p>Task id from the URL: {{ id }}</p>
  </PagePlaceholder>
</template>
