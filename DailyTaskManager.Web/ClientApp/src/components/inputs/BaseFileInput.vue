<script setup lang="ts">
/**
 * A field to choose ONE file. The v-model is a File, or null when nothing is chosen:
 *
 *   <BaseFileInput v-model="file" label="File" hint="At most 10 MB." />
 */
import { useTemplateRef, watch } from 'vue'
import BaseField from './BaseField.vue'
import type { FieldProps } from './fieldProps'

const model = defineModel<File | null>({ required: true })

defineProps<FieldProps & { disabled?: boolean }>()

const input = useTemplateRef('input')

// v-model does not work on <input type="file">: for safety, a page may read the user's choice but never set it.
// So we listen to "change" and fill the model ourselves.
function onChange(): void {
  model.value = input.value?.files?.[0] ?? null
}

// The only thing we may write is '' = "forget the choice". Needed when the parent sets the model back to null.
watch(model, (file) => {
  if (!file && input.value) input.value.value = ''
})
</script>

<template>
  <BaseField v-slot="{ control }" :label="label" :hint="hint" :error="error">
    <input v-bind="control" ref="input" type="file" :disabled="disabled" @change="onChange" />
  </BaseField>
</template>
