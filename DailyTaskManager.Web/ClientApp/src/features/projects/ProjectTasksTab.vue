<script setup lang="ts">
/** /projects/:id/tasks — the project's tasks in a table. (The Kanban view comes in phase 42.) */
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ProjectDetails } from '@/api/projects'
import { tasksApi, type TaskItemStatus, type TaskListItem } from '@/api/tasks'
import BaseAlert from '@/components/BaseAlert.vue'
import BasePager from '@/components/BasePager.vue'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import { useApi } from '@/composables/useApi'
import { formatDay } from '@/utils/dates'

const PAGE_SIZE = 10

const props = defineProps<{ project: ProjectDetails }>()

const route = useRoute()
const router = useRouter()

// Like the projects list: the page number lives in the URL (?page=2), and a wrong value becomes 1.
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value >= 1 ? value : 1
})

function goToPage(newPage: number): void {
  void router.push({ query: newPage === 1 ? {} : { page: newPage } })
}

const { data: list, error, isLoading, execute } = useApi(tasksApi.listByProject)

watch(
  page,
  (current) => {
    // Leaving for another tab also changes the URL: don't load a list that is closing.
    if (route.name !== 'project-tasks') return
    void execute(props.project.id, { page: current, pageSize: PAGE_SIZE })
  },
  { immediate: true },
)

// ?page=9 but there are only 2 pages: go to the last one.
watch(list, (result) => {
  if (result && result.items.length === 0 && result.totalCount > 0) {
    void router.replace({ query: { page: Math.ceil(result.totalCount / PAGE_SIZE) } })
  }
})

const columns: DataTableColumn<TaskListItem>[] = [
  { key: 'title', label: 'Title' },
  { key: 'status', label: 'Status' },
  { key: 'priority', label: 'Priority' },
  { key: 'dueDate', label: 'Due' },
]

const statusLabels: Record<TaskItemStatus, string> = {
  Todo: 'To do',
  InProgress: 'In progress',
  Done: 'Done',
}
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

        <template #cell-status="{ row }">{{ statusLabels[row.status] }}</template>

        <template #cell-dueDate="{ row }">
          <time v-if="row.dueDate" :datetime="row.dueDate" :class="{ overdue: row.isOverdue }">
            {{ formatDay(row.dueDate) }}<template v-if="row.isOverdue"> (overdue)</template>
          </time>
          <span v-else class="muted">—</span>
        </template>

        <template #empty>No tasks yet.</template>
      </DataTable>

      <BasePager
        :page="page"
        :page-size="PAGE_SIZE"
        :total-count="list.totalCount"
        item-name="tasks"
        @change="goToPage"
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

.overdue {
  color: var(--color-danger);
}

.muted {
  color: var(--color-text-muted);
}
</style>
