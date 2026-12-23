<script setup lang="ts">
/** /projects/:id/tasks — the project's tasks in a table: create, edit, delete. (Kanban view: phase 42.) */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Guid } from '@/api/types'
import type { ProjectDetails } from '@/api/projects'
import { tasksApi, type TaskItemStatus, type TaskListItem } from '@/api/tasks'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseModal from '@/components/BaseModal.vue'
import BasePager from '@/components/BasePager.vue'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import { useApi } from '@/composables/useApi'
import TaskForm from '@/features/tasks/TaskForm.vue'
import { useToast } from '@/plugins/toast'
import { formatDay } from '@/utils/dates'

const PAGE_SIZE = 10

const props = defineProps<{ project: ProjectDetails }>()

// The project's task counts changed: the parent (ProjectDetailsPage) loads the project again.
const emit = defineEmits<{ changed: [] }>()

const route = useRoute()
const router = useRouter()
const toast = useToast()

// ---------- The list ----------

// Like the projects list: the page number lives in the URL (?page=2), and a wrong value becomes 1.
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value >= 1 ? value : 1
})

function goToPage(newPage: number): void {
  void router.push({ query: newPage === 1 ? {} : { page: newPage } })
}

const { data: list, error, isLoading, execute } = useApi(tasksApi.listByProject)

function load(): void {
  void execute(props.project.id, { page: page.value, pageSize: PAGE_SIZE })
}

watch(
  page,
  () => {
    // Leaving for another tab also changes the URL: don't load a list that is closing.
    if (route.name === 'project-tasks')
      load()
  },
  { immediate: true },
)

// ?page=9 but there are only 2 pages (or the last task of page 3 was deleted): go to the last one.
watch(list, (result) => {
  if (result && result.items.length === 0 && result.totalCount > 0) {
    void router.replace({ query: { page: Math.ceil(result.totalCount / PAGE_SIZE) } })
  }
})

/** After every create, edit or delete. */
function onChanged(message: string): void {
  toast.success(message)
  load()
  emit('changed')
}

// ---------- Create and edit (one modal, one form) ----------

const isFormOpen = ref(false)
const editedTask = ref<TaskListItem>() // undefined = the form creates a new task

function openForm(task?: TaskListItem): void {
  editedTask.value = task
  isFormOpen.value = true
}

function onSaved(): void {
  isFormOpen.value = false
  onChanged(editedTask.value ? 'Task saved.' : 'Task created.')
}

// ---------- Delete ----------

const isDeleteOpen = ref(false)
const taskToDelete = ref<TaskListItem>()

const deletion = useApi(async (id: Guid) => {
  await tasksApi.remove(id)
  return true
})

function askDelete(task: TaskListItem): void {
  deletion.reset() // no old error from an earlier try
  taskToDelete.value = task
  isDeleteOpen.value = true
}

async function confirmDelete(): Promise<void> {
  if (taskToDelete.value && (await deletion.execute(taskToDelete.value.id))) {
    isDeleteOpen.value = false
    onChanged('Task deleted.')
  }
}

// ---------- The table ----------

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
    <div class="toolbar">
      <button type="button" class="primary" @click="openForm()">New task</button>
    </div>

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

        <!-- aria-label: a screen reader says "Edit Buy milk", not just "Edit" on every row. -->
        <template #actions="{ row }">
          <span class="row-actions">
            <button type="button" :aria-label="`Edit ${row.title}`" @click="openForm(row)">Edit</button>
            <button type="button" :aria-label="`Delete ${row.title}`" @click="askDelete(row)">Delete</button>
          </span>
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

    <BaseModal v-model="isFormOpen" :title="editedTask ? 'Edit task' : 'New task'">
      <TaskForm :project-id="project.id" :task="editedTask" @saved="onSaved" />
    </BaseModal>

    <BaseModal v-model="isDeleteOpen" title="Delete task?">
      <BaseAlert v-if="deletion.error.value">
        {{ deletion.error.value.detail ?? deletion.error.value.title }}
      </BaseAlert>
      <p>
        “{{ taskToDelete?.title }}” will be deleted with its comments and attachments. This can't be undone.
      </p>
      <template #footer>
        <button type="button" @click="isDeleteOpen = false">Cancel</button>
        <button type="button" class="danger" :disabled="deletion.isLoading.value" @click="confirmDelete">
          Delete
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  justify-content: flex-end;
  margin-block-end: 1rem;
}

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

.overdue {
  color: var(--color-danger);
}

.muted {
  color: var(--color-text-muted);
}

button {
  padding: 0.4rem 1rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.row-actions button {
  padding: 0.1rem 0.6rem;
  font-size: 0.85rem;
}

button.primary {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

button.danger {
  border-color: var(--color-danger);
  background: var(--color-danger);
  color: var(--color-on-primary);
}

button:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>
