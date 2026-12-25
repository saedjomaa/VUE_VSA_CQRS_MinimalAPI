<script setup lang="ts">
/** The tasks as a board: one column per status, with Edit and Delete on each card. No drag & drop. */
import type { TaskListItem } from '@/api/tasks'
import TagChips from '@/features/tags/TagChips.vue'
import { taskStatusLabels } from './taskStatus'

defineProps<{ tasks: TaskListItem[] }>()

// Only says what the user wants. The parent (ProjectTasksTab) has the form and the "Delete task?" question.
const emit = defineEmits<{
  edit: [task: TaskListItem]
  delete: [task: TaskListItem]
}>()
</script>

<template>
  <div class="board">
    <!-- v-for over an object gives (value, key): ('To do', 'Todo'), ('In progress', 'InProgress')... -->
    <section v-for="(label, status) in taskStatusLabels" :key="status" class="column">
      <h2>{{ label }}</h2>
      <ul>
        <!-- filter = Where in LINQ: each column takes only its own tasks. -->
        <li v-for="task in tasks.filter((item) => item.status === status)" :key="task.id">
          {{ task.title }}
          <TagChips :tags="task.tags" class="card-tags" />
          <!-- aria-label: a screen reader says "Edit Buy milk", not just "Edit" on every card. -->
          <span class="card-actions">
            <button type="button" :aria-label="`Edit ${task.title}`" @click="emit('edit', task)">
              Edit
            </button>
            <button
              type="button"
              :aria-label="`Delete ${task.title}`"
              @click="emit('delete', task)"
            >
              Delete
            </button>
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
/* Three equal columns; on a narrow screen the board scrolls sideways instead of squeezing them. */
.board {
  display: grid;
  grid-template-columns: repeat(3, minmax(12rem, 1fr));
  gap: 1rem;
  overflow-x: auto;
}

.column {
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
}

h2 {
  margin-block-end: 0.75rem;
  font-size: 1rem;
}

ul {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: var(--color-background);
  overflow-wrap: anywhere;
}

.card-tags {
  margin-block-start: 0.35rem;
}

.card-actions {
  display: flex;
  gap: 0.5rem;
  margin-block-start: 0.5rem;
}

button {
  padding: 0.1rem 0.6rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}
</style>
