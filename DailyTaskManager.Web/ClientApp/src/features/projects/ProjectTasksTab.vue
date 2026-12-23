<script setup lang="ts">
/**
 * /projects/:id/tasks — the project's tasks, as a list or as a Kanban board (?view=kanban).
 * The two views only SHOW the tasks; creating, editing and deleting is here, once for both.
 */
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Guid } from '@/api/types'
import type { ProjectDetails } from '@/api/projects'
import { tasksApi, type TaskListItem } from '@/api/tasks'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseModal from '@/components/BaseModal.vue'
import { useApi } from '@/composables/useApi'
import TaskForm from '@/features/tasks/TaskForm.vue'
import TaskKanbanView from '@/features/tasks/TaskKanbanView.vue'
import TaskListView from '@/features/tasks/TaskListView.vue'
import { useToast } from '@/plugins/toast'

defineProps<{ project: ProjectDetails }>()

// The project's task counts changed: the parent (ProjectDetailsPage) loads the project again.
const emit = defineEmits<{ changed: [] }>()

const route = useRoute()
const router = useRouter()
const toast = useToast()

// ---------- List or Kanban ----------

// Name → component. A component is a normal value: it can sit in an object and be chosen at runtime.
// (A plain object, not a ref: the components themselves never change, only which one we pick.)
const views = {
  list: { label: 'List', component: TaskListView },
  kanban: { label: 'Kanban', component: TaskKanbanView },
}
type ViewName = keyof typeof views // 'list' | 'kanban'

// The choice lives in the URL, like every filter. Anything but "kanban" is the list.
const view = computed<ViewName>(() => (route.query.view === 'kanban' ? 'kanban' : 'list'))

function showView(name: ViewName): void {
  void router.push({ query: name === 'list' ? {} : { view: name } })
}

// ---------- After a change ----------

// The views load their own tasks. A new version number tells the one on screen to load again.
const version = ref(1)

function onChanged(message: string): void {
  toast.success(message)
  version.value++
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
        <!-- v-for over an object gives (value, key). aria-pressed: "this button is the active one". -->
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

    <!-- A DYNAMIC component: ":is" says WHICH component to draw here. When it changes, Vue removes the old one
         and creates the new one. The props and events are written once, because both views have the same ones. -->
    <component
      :is="views[view].component"
      :project-id="project.id"
      :version="version"
      @edit="openForm"
      @delete="askDelete"
    />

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
  justify-content: space-between;
  gap: 1rem;
  margin-block-end: 1rem;
}

.view-switch {
  display: flex;
  gap: 0.25rem;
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
