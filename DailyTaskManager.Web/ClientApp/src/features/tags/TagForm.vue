<script setup lang="ts">
/** Adds a tag. Only "create": the API has no "edit tag". Same idea as ProjectForm.vue. */
import { reactive, useTemplateRef } from 'vue'
import { tagsApi } from '@/api/tags'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseInput from '@/components/inputs/BaseInput.vue'
import { useApi } from '@/composables/useApi'

/** Same as Tag.DefaultColor in C#. */
const DEFAULT_COLOR = '#64748b'

const emit = defineEmits<{ saved: [] }>()

const form = reactive({ name: '', color: DEFAULT_COLOR })

// The <BaseInput ref="nameInput"> below. A ref on a COMPONENT gives only what it exposes: here focus().
const nameInput = useTemplateRef('nameInput')

const { error, isLoading, execute } = useApi(tagsApi.create)

async function submit(): Promise<void> {
  if (await execute(form)) {
    // The form stays on the page, so empty it and put the cursor back: ready to type the next tag.
    Object.assign(form, { name: '', color: DEFAULT_COLOR })
    nameInput.value?.focus()
    emit('saved')
  }
}
</script>

<template>
  <form novalidate @submit.prevent="submit">
    <!-- For example 409: "You already have a tag with this name." -->
    <BaseAlert v-if="error && !error.isValidation">{{ error.detail ?? error.title }}</BaseAlert>

    <BaseInput
      ref="nameInput"
      v-model="form.name"
      label="Name"
      required
      :error="error?.fieldError('name')"
    />
    <BaseInput
      v-model="form.color"
      label="Color"
      type="color"
      :error="error?.fieldError('color')"
    />

    <button type="submit" :disabled="isLoading">Add tag</button>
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
