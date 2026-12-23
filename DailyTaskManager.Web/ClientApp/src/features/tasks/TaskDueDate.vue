<script setup lang="ts">
/** A task's due date, red when it is overdue. Used by the list and by the Kanban cards. */
import type { TaskListItem } from '@/api/tasks'
import { formatDay } from '@/utils/dates'

defineProps<{ task: TaskListItem }>()
</script>

<template>
  <time v-if="task.dueDate" :datetime="task.dueDate" :class="{ overdue: task.isOverdue }">
    {{ formatDay(task.dueDate) }}<template v-if="task.isOverdue"> (overdue)</template>
  </time>
  <span v-else class="muted">—</span>
</template>

<style scoped>
.overdue {
  color: var(--color-danger);
}

.muted {
  color: var(--color-text-muted);
}
</style>
