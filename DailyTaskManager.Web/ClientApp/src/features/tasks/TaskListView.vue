<script setup lang="ts">
/**
 * A project's tasks as a table with pages. One of the two views of ProjectTasksTab (the other: TaskKanbanView).
 * Both views have the SAME props and events, so the tab can swap them with <component :is>.
 */
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Guid } from '@/api/types'
import { tasksApi, type TaskListItem } from '@/api/tasks'
import BaseAlert from '@/components/BaseAlert.vue'
import BasePager from '@/components/BasePager.vue'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import { useApi } from '@/composables/useApi'
import TaskDueDate from './TaskDueDate.vue'
import { taskStatusLabels } from './taskStatus'

const PAGE_SIZE = 10

const props = defineProps<{
  projectId: Guid
  /** Goes up by 1 after every create, edit or delete: time to load again. */
  version: number
}>()

const emit = defineEmits<{ edit: [task: TaskListItem]; delete: [task: TaskListItem] }>()

const route = useRoute()
const router = useRouter()

// Like the projects list: the page number lives in the URL (?page=2), and a wrong value becomes 1.
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value >= 1 ? value : 1
})

/** The same address with another page. Page 1 is the default, so it is left out of the URL. */
function pageLink(newPage: number) {
  return { query: { ...route.query, page: newPage === 1 ? undefined : newPage } }
}

const { data: list, error, isLoading, execute } = useApi(tasksApi.listByProject)

// flush: 'post' = run AFTER the screen is updated. Switching to Kanban or to another tab also changes the URL;
// by then this component is already removed, and its watchers with it, so a closing list never loads again.
watch(
  [page, () => props.version],
  () => void execute(props.projectId, { page: page.value, pageSize: PAGE_SIZE }),
  { immediate: true, flush: 'post' },
)

// ?page=9 but there are only 2 pages (or the last task of page 3 was deleted): go to the last one.
watch(list, (result) => {
  if (result && result.items.length === 0 && result.totalCount > 0) {
    void router.replace(pageLink(Math.ceil(result.totalCount / PAGE_SIZE)))
  }
})

const columns: DataTableColumn<TaskListItem>[] = [
  { key: 'title', label: 'Title' },
  { key: 'status', label: 'Status' },
  { key: 'priority', label: 'Priority' },
  { key: 'dueDate', label: 'Due' },
]
</script>

<template>
  <div>
    <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>

    <p v-if="isLoading && !list" class="muted">Loading…</p>

    <div v-if="list" class="results" :class="{ loading: isLoading }" :aria-busy="isLoading">
      <DataTable :columns="columns" :rows="list.items">
        <template #cell-title="{ row }">
          <RouterLink :to="{ name: 'task-details', params: { id: row.id } }">{{ row.title }}</RouterLink>
        </template>

        <template #cell-status="{ row }">{{ taskStatusLabels[row.status] }}</template>

        <template #cell-dueDate="{ row }"><TaskDueDate :task="row" /></template>

        <!-- aria-label: a screen reader says "Edit Buy milk", not just "Edit" on every row. -->
        <template #actions="{ row }">
          <span class="row-actions">
            <button type="button" :aria-label="`Edit ${row.title}`" @click="emit('edit', row)">Edit</button>
            <button type="button" :aria-label="`Delete ${row.title}`" @click="emit('delete', row)">
              Delete
            </button>
          </span>
        </template>

        <template #empty>No tasks yet.</template>
      </DataTable>

      <BasePager
        :page="page"
        :page-size="PAGE_SIZE"
        :total-count="list.totalCount"
        item-name="tasks"
        @change="router.push(pageLink($event))"
      />
    </div>
  </div>
</template>

<style scoped>
.results {
  transition: opacity 0.2s;
}

.results.loading {
  opacity: 0.6;
}

.row-actions {
  display: inline-flex;
  gap: 0.5rem;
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
  font-size: 0.85rem;
  cursor: pointer;
}
</style>
