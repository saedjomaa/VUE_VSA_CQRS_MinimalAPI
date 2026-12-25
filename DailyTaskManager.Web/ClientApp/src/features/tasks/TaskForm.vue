<script setup lang="ts">
/**
 * One form to create a task (only projectId) or to edit one (with task). Same idea as ProjectForm.vue.
 * The status is not here: it changes with its own API call (PATCH /api/tasks/{id}/status).
 */
import { computed, reactive, watch } from 'vue'
import type { Guid } from '@/api/types'
import { tasksApi, type TaskInput, type TaskListItem, type TaskPriority } from '@/api/tasks'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseInput from '@/components/inputs/BaseInput.vue'
import BaseSelect from '@/components/inputs/BaseSelect.vue'
import BaseTextarea from '@/components/inputs/BaseTextarea.vue'
import { useApi } from '@/composables/useApi'
import TagPicker from '@/features/tags/TagPicker.vue'

const props = defineProps<{
  projectId: Guid
  /** The task to edit. Missing = create a new task. */
  task?: TaskListItem
}>()

const emit = defineEmits<{
  saved: []
  /** true = the form has text that is not saved; false = nothing to lose. */
  unsavedChange: [hasUnsaved: boolean]
}>()

const priorities: TaskPriority[] = ['Low', 'Medium', 'High']

// The inputs work with text, so "no description" and "no date" are '' here, and become null in save().
function savedValues() {
  return {
    title: props.task?.title ?? '',
    description: props.task?.description ?? '',
    priority: props.task?.priority ?? 'Medium',
    dueDate: props.task?.dueDate ?? '',
    tagIds: props.task?.tags.map((tag) => tag.id) ?? [],
  }
}

const form = reactive(savedValues())

/** The same tags in another order are not a change, and two arrays are never "===": compare them as sorted text. */
const tagsKey = (ids: Guid[]) => [...ids].sort().join()

// The parent loaded the task again (after a save): show what the server really kept.
watch(
  () => props.task,
  () => Object.assign(form, savedValues()),
)

const hasUnsaved = computed(() => {
  const saved = savedValues()
  return (
    form.title !== saved.title ||
    form.description !== saved.description ||
    form.priority !== saved.priority ||
    form.dueDate !== saved.dueDate ||
    tagsKey(form.tagIds) !== tagsKey(saved.tagIds)
  )
})

watch(hasUnsaved, (value) => emit('unsavedChange', value))

async function save(): Promise<true> {
  const input: TaskInput = {
    title: form.title,
    description: form.description || null,
    priority: form.priority,
    dueDate: form.dueDate || null,
    tagIds: form.tagIds,
  }

  if (props.task) {
    await tasksApi.update(props.task.id, input)
  } else {
    await tasksApi.create(props.projectId, input)
  }
  return true // execute() gives undefined on failure, so "true" means it worked
}

const { error, isLoading, execute } = useApi(save)

async function submit(): Promise<void> {
  if (await execute()) emit('saved')
}
</script>

<template>
  <form novalidate @submit.prevent="submit">
    <BaseAlert v-if="error && !error.isValidation">{{ error.detail ?? error.title }}</BaseAlert>

    <BaseInput v-model="form.title" label="Title" required :error="error?.fieldError('title')" />

    <BaseTextarea
      v-model="form.description"
      label="Description"
      :error="error?.fieldError('description')"
    />

    <BaseSelect
      v-model="form.priority"
      label="Priority"
      :options="priorities"
      :error="error?.fieldError('priority')"
    />

    <!-- type="date" gives "2026-12-31": exactly what a C# DateOnly needs. -->
    <BaseInput
      v-model="form.dueDate"
      label="Due date"
      type="date"
      hint="Optional."
      :error="error?.fieldError('dueDate')"
    />

    <TagPicker v-model="form.tagIds" :error="error?.fieldError('tagIds')" />

    <button type="submit" :disabled="isLoading">{{ task ? 'Save' : 'Create task' }}</button>
  </form>
</template>

<style scoped>
button {
  padding: 0.4rem 1rem;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font: inherit;
  cursor: pointer;
}

button:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>
