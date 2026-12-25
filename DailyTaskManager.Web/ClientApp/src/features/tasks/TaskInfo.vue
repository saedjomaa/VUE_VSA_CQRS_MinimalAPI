<script setup lang="ts">
/** The "Details" tab of the task page. Only shows the task its parent (TaskDetailsPage) loaded. */
import type { TaskDetails } from '@/api/tasks'
import BaseCard from '@/components/BaseCard.vue'
import TagChips from '@/features/tags/TagChips.vue'
import { formatDate } from '@/utils/dates'
import TaskDueDate from './TaskDueDate.vue'
import { taskStatusLabels } from './taskStatus'

defineProps<{ task: TaskDetails }>()
</script>

<template>
  <BaseCard title="About this task">
    <dl>
      <dt>Description</dt>
      <dd class="description">{{ task.description ?? '—' }}</dd>

      <dt>Status</dt>
      <dd>{{ taskStatusLabels[task.status] }}</dd>

      <dt>Priority</dt>
      <dd>{{ task.priority }}</dd>

      <dt>Due</dt>
      <dd><TaskDueDate :task="task" /></dd>

      <dt>Tags</dt>
      <dd v-if="task.tags.length > 0"><TagChips :tags="task.tags" /></dd>
      <dd v-else>—</dd>

      <dt>Created</dt>
      <dd>
        <time :datetime="task.createdAtUtc">{{ formatDate(task.createdAtUtc) }}</time>
      </dd>
    </dl>
  </BaseCard>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.75rem 1.5rem;
}

dt {
  color: var(--color-text-muted);
}

.description {
  white-space: pre-line; /* keep the line breaks the user typed */
  overflow-wrap: anywhere;
}
</style>
