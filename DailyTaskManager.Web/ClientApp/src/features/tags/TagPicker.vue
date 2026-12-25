<script setup lang="ts">
/**
 * Choose any number of the user's tags. The v-model is an ARRAY with the ids of the chosen tags:
 *
 *   <TagPicker v-model="form.tagIds" :error="..." />
 *
 * It loads the tags itself. It is not built on BaseField: that has one label for ONE input, and here there are
 * many checkboxes. In HTML a group of inputs is a <fieldset>, and its title is the <legend>.
 */
import { tagsApi } from '@/api/tags'
import type { Guid } from '@/api/types'
import { useApi } from '@/composables/useApi'

const model = defineModel<Guid[]>({ required: true })

defineProps<{ error?: string }>()

const { data: tags, error: loadError } = useApi(tagsApi.list, { immediate: true })
</script>

<template>
  <fieldset>
    <legend>Tags</legend>

    <p v-if="loadError" class="error">{{ loadError.detail ?? loadError.title }}</p>
    <p v-else-if="tags?.length === 0" class="muted">No tags yet. Add them on the Tags page.</p>

    <div class="options">
      <!-- Many checkboxes with the SAME v-model, an array: Vue adds the checkbox's :value to the array when it is
           checked and takes it out when it is unchecked. -->
      <label v-for="tag in tags" :key="tag.id">
        <input v-model="model" type="checkbox" :value="tag.id" />
        <span class="dot" :style="{ backgroundColor: tag.color }"></span>
        {{ tag.name }}
      </label>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
  </fieldset>
</template>

<style scoped>
fieldset {
  margin-block-end: 1rem;
  padding: 0;
  border: 0;
}

legend {
  margin-block-end: 0.25rem;
  padding: 0;
  color: var(--color-heading);
  font-size: 0.9rem;
}

.options {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 1rem;
}

label {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  cursor: pointer;
}

input {
  accent-color: var(--color-primary);
}

.dot {
  flex: none;
  inline-size: 0.6rem;
  block-size: 0.6rem;
  border-radius: 50%;
}

.muted,
.error {
  font-size: 0.85rem;
}

.muted {
  color: var(--color-text-muted);
}

.error {
  color: var(--color-danger);
}
</style>
