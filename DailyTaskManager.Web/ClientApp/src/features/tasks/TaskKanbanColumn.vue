<script setup lang="ts">
/** One column of the Kanban board: loads and shows the project's tasks of ONE status. */
import { useId, watch } from 'vue'
import type { Guid } from '@/api/types'
import { tasksApi, type TaskItemStatus, type TaskListItem } from '@/api/tasks'
import BaseAlert from '@/components/BaseAlert.vue'
import { useApi } from '@/composables/useApi'
import TaskDueDate from './TaskDueDate.vue'
import { taskStatusLabels } from './taskStatus'

/** The most the API gives in one request. A column has no pages; it says so when there are more. */
const MAXIMUM_CARDS = 50

const props = defineProps<{
  projectId: Guid
  status: TaskItemStatus
  version: number
}>()

const emit = defineEmits<{ edit: [task: TaskListItem]; delete: [task: TaskListItem] }>()

const headingId = useId()

const { data: list, error, isLoading, execute } = useApi(tasksApi.listByProject)

watch(
  () => props.version,
  () => void execute(props.projectId, { status: props.status, pageSize: MAXIMUM_CARDS }),
  { immediate: true },
)
</script>

<template>
  <section class="column" :aria-labelledby="headingId" :aria-busy="isLoading">
    <header>
      <h2 :id="headingId">{{ taskStatusLabels[status] }}</h2>
      <span v-if="list" class="muted">{{ list.totalCount }}</span>
    </header>

    <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>

    <p v-if="isLoading && !list" class="muted">Loading…</p>

    <template v-if="list">
      <ul v-if="list.items.length > 0">
        <li v-for="task in list.items" :key="task.id" class="card">
          <RouterLink :to="{ name: 'task-details', params: { id: task.id } }">{{ task.title }}</RouterLink>

          <p class="details">
            <span>{{ task.priority }}</span>
            <TaskDueDate v-if="task.dueDate" :task="task" />
          </p>

          <p v-if="task.tags.length > 0" class="tags">
            <!-- A tag's color is DATA (chosen by the user), so it is set inline. -->
            <span v-for="tag in task.tags" :key="tag.id" class="tag" :style="{ borderColor: tag.color }">
              {{ tag.name }}
            </span>
          </p>

          <div class="actions">
            <button type="button" :aria-label="`Edit ${task.title}`" @click="emit('edit', task)">Edit</button>
            <button type="button" :aria-label="`Delete ${task.title}`" @click="emit('delete', task)">
              Delete
            </button>
          </div>
        </li>
      </ul>
      <p v-else class="muted">No tasks.</p>

      <p v-if="list.totalCount > list.items.length" class="muted">
        Showing the first {{ list.items.length }} of {{ list.totalCount }}. Use the list to see all.
      </p>
    </template>
  </section>
</template>

<style scoped>
.column {
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background-mute);
}

header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-block-end: 0.75rem;
}

h2 {
  color: var(--color-heading);
  font-size: 1rem;
}

ul {
  display: grid;
  gap: 0.75rem;
  padding: 0;
  list-style: none;
}

.card {
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background-soft);
  overflow-wrap: anywhere; /* a very long word breaks instead of leaving the card */
}

.details,
.tags,
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
  margin-block-start: 0.5rem;
  font-size: 0.85rem;
}

.details {
  justify-content: space-between;
  color: var(--color-text-muted);
}

.tag {
  padding: 0 0.4rem;
  border: 1px solid;
  border-radius: var(--radius);
}

.muted {
  color: var(--color-text-muted);
}

button {
  padding: 0.1rem 0.6rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}
</style>
