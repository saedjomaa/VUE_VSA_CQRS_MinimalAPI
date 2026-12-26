<script setup lang="ts">
/**
 * ONE form for two jobs: without a project it creates a new one, with a project it edits that one.
 *
 *   <ProjectForm @saved="openProject" />
 *   <ProjectForm :project="project" @saved="reload" />
 *
 * It saves by itself and shows its own errors; the parent only hears "saved" and decides what happens next.
 */
import { reactive } from 'vue'
import type { Guid } from '@/api/types'
import { projectsApi, type ProjectDetails } from '@/api/projects'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseInput from '@/components/inputs/BaseInput.vue'
import BaseTextarea from '@/components/inputs/BaseTextarea.vue'
import { useApi } from '@/composables/useApi'

/** Same as Project.DefaultColor in C#: a color input needs a start value. */
const DEFAULT_COLOR = '#3b82f6'

const props = defineProps<{
  /** The project to edit. Missing = create a new project. */
  project?: ProjectDetails
}>()

const emit = defineEmits<{ saved: [id: Guid] }>()

// A COPY of the project's values (props are read-only, and nothing may change before the user saves).
const form = reactive({
  name: props.project?.name ?? '',
  description: props.project?.description ?? '',
  color: props.project?.color ?? DEFAULT_COLOR,
})

/** The only place where create and edit differ. Returns the project's id. */
async function save(): Promise<Guid> {
  if (props.project) {
    await projectsApi.update(props.project.id, form)
    return props.project.id
  }
  return (await projectsApi.create(form)).id
}

const { error, isLoading, execute } = useApi(save)

async function submit(): Promise<void> {
  const id = await execute() // undefined = it failed, and "error" says why
  if (id) emit('saved', id)
}
</script>

<template>
  <form novalidate @submit.prevent="submit">
    <BaseAlert v-if="error && !error.isValidation">{{ error.detail ?? error.title }}</BaseAlert>

    <BaseInput v-model="form.name" label="Name" required :error="error?.fieldError('name')" />

    <BaseTextarea
      v-model="form.description"
      label="Description"
      :error="error?.fieldError('description')"
    />

    <BaseInput
      v-model="form.color"
      label="Color"
      type="color"
      :error="error?.fieldError('color')"
    />

    <button type="submit" :disabled="isLoading">{{ project ? 'Save' : 'Create project' }}</button>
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
