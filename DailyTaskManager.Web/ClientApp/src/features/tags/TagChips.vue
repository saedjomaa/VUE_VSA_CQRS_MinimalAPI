<script setup lang="ts">
/** Shows tags: a colored dot and the name. Used by the task page, the table, the board and the Tags page. */
import type { TaskTag } from '@/api/tasks'

defineProps<{ tags: TaskTag[] }>()
</script>

<template>
  <ul v-if="tags.length > 0" class="chips">
    <li v-for="tag in tags" :key="tag.id">
      <!-- :style and not v-bind() in CSS: v-bind() gives ONE value per component, and here every tag has its own. -->
      <span class="dot" :style="{ backgroundColor: tag.color }"></span>
      {{ tag.name }}
    </li>
  </ul>
</template>

<style scoped>
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  padding: 0;
  list-style: none;
}

li {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.05rem 0.6rem;
  border: 1px solid var(--color-border-hover);
  border-radius: 1rem;
  font-size: 0.8rem;
  overflow-wrap: anywhere;
}

.dot {
  flex: none;
  inline-size: 0.6rem;
  block-size: 0.6rem;
  border-radius: 50%;
}
</style>
