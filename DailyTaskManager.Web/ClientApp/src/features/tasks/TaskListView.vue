<script setup lang="ts">
/** The tasks as a table, with a status list and the Edit and Delete buttons in each row. */
import { toApiError } from '@/api/apiError'
import { tasksApi, type TaskItemStatus, type TaskListItem } from '@/api/tasks'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import TagChips from '@/features/tags/TagChips.vue'
import { useToast } from '@/plugins/toast'
import TaskDueDate from './TaskDueDate.vue'
import { taskStatusLabels } from './taskStatus'

defineProps<{ tasks: TaskListItem[] }>()

const emit = defineEmits<{
  edit: [task: TaskListItem]
  delete: [task: TaskListItem]
  statusChanged: []
}>()

const toast = useToast()

const columns: DataTableColumn<TaskListItem>[] = [
  { key: 'title', label: 'Title' },
  { key: 'status', label: 'Status' },
  { key: 'priority', label: 'Priority' },
  { key: 'dueDate', label: 'Due' },
  { key: 'tags', label: 'Tags' },
]

async function changeStatus(task: TaskListItem, event: Event): Promise<void> {
  const select = event.target as HTMLSelectElement

  try {
    await tasksApi.changeStatus(task.id, select.value as TaskItemStatus)
    emit('statusChanged')
  } catch (caught) {
    // Not saved. The browser already shows the new choice, so put the old one back.
    select.value = task.status
    const failure = toApiError(caught)
    toast.error(failure.detail ?? failure.title)
  }
}
</script>

<template>
  <DataTable :columns="columns" :rows="tasks">
    <template #cell-title="{ row }">
      <RouterLink :to="{ name: 'task-details', params: { id: row.id } }">{{
        row.title
      }}</RouterLink>
    </template>

    <!-- v-for over an object gives (value, key): ('To do', 'Todo'), ('In progress', 'InProgress')... -->
    <template #cell-status="{ row }">
      <select
        :value="row.status"
        :aria-label="`Status of ${row.title}`"
        @change="changeStatus(row, $event)"
      >
        <option v-for="(label, status) in taskStatusLabels" :key="status" :value="status">
          {{ label }}
        </option>
      </select>
    </template>

    <template #cell-dueDate="{ row }"><TaskDueDate :task="row" /></template>

    <template #cell-tags="{ row }"><TagChips :tags="row.tags" /></template>

    <!-- aria-label: a screen reader says "Edit Buy milk", not just "Edit" on every row. -->
    <template #actions="{ row }">
      <span class="row-actions">
        <button type="button" :aria-label="`Edit ${row.title}`" @click="emit('edit', row)">
          Edit
        </button>
        <button type="button" :aria-label="`Delete ${row.title}`" @click="emit('delete', row)">
          Delete
        </button>
      </span>
    </template>

    <template #empty>No tasks yet.</template>
  </DataTable>
</template>

<style scoped>
select {
  padding: 0.2rem 0.4rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
  font-size: 0.85rem;
}

.row-actions {
  display: inline-flex;
  gap: 0.5rem;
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
