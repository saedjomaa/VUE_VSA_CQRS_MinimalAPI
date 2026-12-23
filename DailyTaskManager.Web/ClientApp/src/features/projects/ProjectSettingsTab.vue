<script setup lang="ts">
/** /projects/:id/settings — edit, archive/restore or delete the project. */
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { toApiError, type ApiError } from '@/api/apiError'
import { projectsApi, type ProjectDetails } from '@/api/projects'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseCard from '@/components/BaseCard.vue'
import BaseInput from '@/components/BaseInput.vue'
import BaseModal from '@/components/BaseModal.vue'
import { useToast } from '@/plugins/toast'

const props = defineProps<{ project: ProjectDetails }>()

// "changed": the project is different on the server now. The parent owns the project, so the PARENT loads it again.
const emit = defineEmits<{ changed: [] }>()

const router = useRouter()
const toast = useToast()

// A COPY of the project's values: typing must not change the header before the user saves (props are read-only).
const form = reactive({
  name: props.project.name,
  description: props.project.description ?? '',
  color: props.project.color,
})

const error = ref<ApiError | null>(null)
const isBusy = ref(false)
const isDeleteOpen = ref(false)

/** Runs one API call with the shared busy/error state. Returns true when it worked. */
async function run(action: () => Promise<void>): Promise<boolean> {
  isBusy.value = true
  error.value = null
  try {
    await action()
    return true
  } catch (caught) {
    error.value = toApiError(caught)
    return false
  } finally {
    isBusy.value = false
  }
}

async function save(): Promise<void> {
  if (await run(() => projectsApi.update(props.project.id, form))) {
    emit('changed')
    toast.success('Project saved.')
  }
}

async function toggleArchived(): Promise<void> {
  const { id, isArchived } = props.project
  if (await run(() => (isArchived ? projectsApi.restore(id) : projectsApi.archive(id)))) {
    emit('changed')
    toast.success(isArchived ? 'Project restored.' : 'Project archived.')
  }
}

async function remove(): Promise<void> {
  const deleted = await run(() => projectsApi.remove(props.project.id))
  isDeleteOpen.value = false
  if (deleted) {
    // replace, not push: the Back button must not return to a project that is gone.
    await router.replace({ name: 'projects' })
    toast.success('Project deleted.')
  }
}
</script>

<template>
  <div class="settings">
    <BaseAlert v-if="error && !error.isValidation" dismissible @close="error = null">
      {{ error.detail ?? error.title }}
    </BaseAlert>

    <BaseCard title="Edit">
      <form novalidate @submit.prevent="save">
        <BaseInput v-model="form.name" label="Name" required :error="error?.fieldError('name')" />

        <label class="field">
          Description
          <textarea v-model="form.description" rows="4"></textarea>
        </label>
        <p v-if="error?.fieldError('description')" class="field-error">
          {{ error.fieldError('description') }}
        </p>

        <label class="field">
          Color
          <input v-model="form.color" type="color" />
        </label>
        <p v-if="error?.fieldError('color')" class="field-error">{{ error.fieldError('color') }}</p>

        <button type="submit" class="primary" :disabled="isBusy">Save</button>
      </form>
    </BaseCard>

    <BaseCard :title="project.isArchived ? 'Restore' : 'Archive'">
      <p class="text">
        {{
          project.isArchived
            ? 'The project is hidden from the projects list. Restore it to show it again.'
            : 'Hide the project from the projects list. Nothing is deleted.'
        }}
      </p>
      <button type="button" :disabled="isBusy" @click="toggleArchived">
        {{ project.isArchived ? 'Restore' : 'Archive' }}
      </button>
    </BaseCard>

    <BaseCard title="Delete">
      <p class="text">Deletes the project with all its tasks, comments and attachments.</p>
      <button type="button" class="danger" :disabled="isBusy" @click="isDeleteOpen = true">
        Delete project
      </button>
    </BaseCard>

    <BaseModal v-model="isDeleteOpen" title="Delete project?">
      <p>
        “{{ project.name }}” and its {{ project.taskCount }} tasks will be deleted for good. This can't be
        undone.
      </p>
      <template #footer>
        <button type="button" @click="isDeleteOpen = false">Cancel</button>
        <button type="button" class="danger" :disabled="isBusy" @click="remove">Delete</button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.settings {
  display: grid;
  gap: 1.5rem;
  max-inline-size: 600px;
}

.field {
  display: block;
  margin-block-end: 1rem;
  color: var(--color-heading);
  font-size: 0.9rem;
}

textarea {
  display: block;
  inline-size: 100%;
  margin-block-start: 0.25rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
  resize: vertical;
}

input[type='color'] {
  display: block;
  inline-size: 4rem;
  block-size: 2.25rem;
  margin-block-start: 0.25rem;
  cursor: pointer;
}

.field-error {
  margin-block: -0.75rem 1rem;
  color: var(--color-danger);
  font-size: 0.85rem;
}

.text {
  margin-block-end: 1rem;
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
