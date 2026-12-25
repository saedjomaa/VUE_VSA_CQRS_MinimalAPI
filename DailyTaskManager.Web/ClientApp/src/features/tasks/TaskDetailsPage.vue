<script setup lang="ts">
/**
 * /tasks/:id — one task with tabs: Details, and ?tab=edit, comments or attachments.
 * <KeepAlive> keeps a hidden tab in memory, so a half-written edit survives a look at Details.
 * onBeforeRouteLeave asks before the whole page is left with unsaved text.
 */
import { computed, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { tasksApi } from '@/api/tasks'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseModal from '@/components/BaseModal.vue'
import { useApi } from '@/composables/useApi'
import TaskAttachments from '@/features/attachments/TaskAttachments.vue'
import TaskComments from '@/features/comments/TaskComments.vue'
import { useToast } from '@/plugins/toast'
import { useAuthStore } from '@/stores/auth'
import TaskForm from './TaskForm.vue'
import TaskInfo from './TaskInfo.vue'

const props = defineProps<{ id: string }>()

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()

// ---------- The task ----------

const { data: task, error, isLoading, execute, reset } = useApi(tasksApi.get)

// Like ProjectDetailsPage: the page is reused for another id, so we watch it.
watch(
  () => props.id,
  (id) => {
    reset()
    void execute(id)
  },
  { immediate: true },
)

// ---------- Tabs ----------

const tabs = {
  details: 'Details',
  edit: 'Edit',
  comments: 'Comments',
  attachments: 'Attachments',
}
type TabName = keyof typeof tabs // 'details' | 'edit' | 'comments' | 'attachments'

// The choice lives in the URL. Any other value is Details.
const tab = computed<TabName>(() => {
  const value = route.query.tab
  return value === 'edit' || value === 'comments' || value === 'attachments' ? value : 'details'
})

function showTab(name: TabName): void {
  void router.push({ query: name === 'details' ? {} : { tab: name } })
}

// ---------- Edit ----------

// Which tabs have text that is not saved. The tabs tell us, with unsavedChange.
const unsaved = reactive({ edit: false, comment: false })

function onSaved(): void {
  unsaved.edit = false
  toast.success('Task saved.')
  void execute(props.id)
  showTab('details')
}

// ---------- Leaving the page with unsaved text ----------

const isLeaveOpen = ref(false)
let answer: (leave: boolean) => void = () => {}

// Runs before another PAGE opens (not when only ?tab changes). It must be here and not in TaskForm: Vue Router
// switches the guard off while a KeepAlive component is hidden, and the text can be lost from Details too.
onBeforeRouteLeave(() => {
  // A logged-out user must reach the login page, whatever is in the form.
  const hasUnsaved = unsaved.edit || unsaved.comment
  if (!hasUnsaved || !auth.isAuthenticated) return true

  isLeaveOpen.value = true
  // The router waits for this promise: true = leave, false = stay. The modal below gives the answer.
  return new Promise<boolean>((resolve) => {
    answer = resolve
  })
})

function leave(): void {
  answer(true)
  isLeaveOpen.value = false
}

// Closed in any other way ("Stay", Esc, the ✕) = stay. After leave() this does nothing: a promise takes only
// its first answer.
watch(isLeaveOpen, (isOpen) => {
  if (!isOpen) answer(false)
})
</script>

<template>
  <!-- 404: a wrong id, a deleted task, or somebody else's (the API never says which). -->
  <p v-if="error?.status === 404">
    This task was not found.
    <RouterLink :to="{ name: 'projects' }">Back to projects</RouterLink>
  </p>
  <BaseAlert v-else-if="error">{{ error.detail ?? error.title }}</BaseAlert>

  <p v-if="isLoading && !task" class="muted">Loading…</p>

  <template v-if="task">
    <RouterLink :to="{ name: 'project-tasks', params: { id: task.projectId } }">
      ← {{ task.projectName }}
    </RouterLink>
    <h1>{{ task.title }}</h1>

    <div class="tabs" role="group" aria-label="Task">
      <button
        v-for="(label, name) in tabs"
        :key="name"
        type="button"
        :aria-pressed="tab === name"
        @click="showTab(name)"
      >
        {{ label }}
      </button>
    </div>

    <!-- Without KeepAlive, v-if DESTROYS the hidden tab with everything typed in it. With KeepAlive it only
         leaves the screen and stays in memory. Only ONE component may be shown inside at a time. -->
    <KeepAlive>
      <TaskInfo v-if="tab === 'details'" :task="task" />
      <TaskForm
        v-else-if="tab === 'edit'"
        :project-id="task.projectId"
        :task="task"
        @saved="onSaved"
        @unsaved-change="unsaved.edit = $event"
      />
      <TaskComments
        v-else-if="tab === 'comments'"
        :task-id="task.id"
        @unsaved-change="unsaved.comment = $event"
      />
      <TaskAttachments v-else :task-id="task.id" />
    </KeepAlive>
  </template>

  <BaseModal v-model="isLeaveOpen" title="Leave without saving?">
    <p>You wrote something on this page that is not saved.</p>
    <template #footer>
      <button type="button" class="plain" @click="isLeaveOpen = false">Stay</button>
      <button type="button" class="danger" @click="leave">Leave</button>
    </template>
  </BaseModal>
</template>

<style scoped>
h1 {
  color: var(--color-heading);
  font-size: 1.5rem;
  overflow-wrap: anywhere;
}

.tabs {
  display: flex;
  gap: 1.5rem;
  margin-block: 1rem 1.5rem;
  border-block-end: 1px solid var(--color-border);
}

.tabs button {
  padding: 0.5rem 0;
  border: 0;
  border-block-end: 3px solid transparent;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  cursor: pointer;
}

.tabs button[aria-pressed='true'] {
  border-block-end-color: var(--color-primary);
  color: var(--color-heading);
}

.plain,
.danger {
  padding: 0.4rem 1rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.danger {
  border-color: var(--color-danger);
  background: var(--color-danger);
  color: var(--color-on-primary);
}

.muted {
  color: var(--color-text-muted);
}
</style>
