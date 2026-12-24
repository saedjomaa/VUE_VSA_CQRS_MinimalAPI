<script setup lang="ts">
/** /projects/:id/tasks — the project's tasks, as a list or as a board (?view=kanban). */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Guid } from '@/api/types'
import type { ProjectDetails } from '@/api/projects'
import { tasksApi, type TaskListItem } from '@/api/tasks'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseModal from '@/components/BaseModal.vue'
import BasePager from '@/components/BasePager.vue'
import { useApi } from '@/composables/useApi'
import TaskForm from '@/features/tasks/TaskForm.vue'
import TaskKanbanView from '@/features/tasks/TaskKanbanView.vue'
import TaskListView from '@/features/tasks/TaskListView.vue'
import { useToast } from '@/plugins/toast'

const PAGE_SIZE = 10
const BOARD_SIZE = 50 // the board has no pages; 50 is the most the API gives in one answer

const props = defineProps<{ project: ProjectDetails }>()

// The project's task counts changed: the parent (ProjectDetailsPage) loads the project again.
const emit = defineEmits<{ changed: [] }>()

const route = useRoute()
const router = useRouter()
const toast = useToast()

// ---------- List or Kanban ----------

// Name → component. A component is a normal value: it can sit in an object and be chosen at runtime.
const views = {
  list: { label: 'List', component: TaskListView },
  kanban: { label: 'Kanban', component: TaskKanbanView },
}
type ViewName = keyof typeof views // 'list' | 'kanban'

// The choice lives in the URL. Anything but "kanban" is the list.
const view = computed<ViewName>(() => (route.query.view === 'kanban' ? 'kanban' : 'list'))

function showView(name: ViewName): void {
  void router.push({ query: name === 'list' ? {} : { view: name } })
}

// ---------- The tasks (loaded here, once for both views) ----------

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

function loadTasks(): void {
  const query =
    view.value === 'kanban'
      ? { page: 1, pageSize: BOARD_SIZE }
      : { page: page.value, pageSize: PAGE_SIZE }
  void execute(props.project.id, query)
}

// flush: 'post' = run AFTER the screen is updated. Going to another tab also changes the URL; by then this
// component is already removed, and its watchers with it, so a closing list never loads again.
watch([page, view], loadTasks, { immediate: true, flush: 'post' })

// ?page=9 but there are only 2 pages (or the last task of page 3 was deleted): go to the last one.
watch(list, (result) => {
  if (result && result.items.length === 0 && result.totalCount > 0) {
    void router.replace(pageLink(Math.ceil(result.totalCount / PAGE_SIZE)))
  }
})

/** After every create, edit, delete or new status. */
function onChanged(message: string): void {
  toast.success(message)
  loadTasks()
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
</script>

<template>
  <div>
    <div class="toolbar">
      <div class="view-switch" role="group" aria-label="View">
        <!-- aria-pressed: "this button is the active one". -->
        <button
          v-for="(option, name) in views"
          :key="name"
          type="button"
          :aria-pressed="view === name"
          @click="showView(name)"
        >
          {{ option.label }}
        </button>
      </div>

      <button type="button" class="primary" @click="openForm()">New task</button>
    </div>

    <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>

    <p v-if="isLoading && !list" class="muted">Loading…</p>

    <div v-if="list" class="results" :class="{ loading: isLoading }" :aria-busy="isLoading">
      <!-- A DYNAMIC component: ":is" says WHICH component to draw here. Both views get the same tasks
           and send edit and delete. Only the list can change the status. -->
      <component
        :is="views[view].component"
        :tasks="list.items"
        @edit="openForm"
        @delete="askDelete"
        @status-changed="onChanged('Status changed.')"
      />

      <p v-if="view === 'kanban' && list.totalCount > list.items.length" class="muted">
        Showing the first {{ list.items.length }} of {{ list.totalCount }} tasks.
      </p>

      <BasePager
        v-if="view === 'list'"
        :page="page"
        :page-size="PAGE_SIZE"
        :total-count="list.totalCount"
        item-name="tasks"
        @change="router.push(pageLink($event))"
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
        “{{ taskToDelete?.title }}” will be deleted with its comments and attachments. This can't be
        undone.
      </p>
      <template #footer>
        <button type="button" @click="isDeleteOpen = false">Cancel</button>
        <button
          type="button"
          class="danger"
          :disabled="deletion.isLoading.value"
          @click="confirmDelete"
        >
          Delete
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-block-end: 1rem;
}

.view-switch {
  display: flex;
  gap: 0.25rem;
}

.results {
  transition: opacity 0.2s;
}

.results.loading {
  opacity: 0.6;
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

.view-switch button[aria-pressed='true'] {
  border-color: var(--color-primary);
  color: var(--color-primary);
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
