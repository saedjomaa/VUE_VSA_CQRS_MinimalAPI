<script setup lang="ts">
/**
 * A text field with several lines:
 *
 *   <BaseTextarea v-model="form.description" label="Description" :error="error?.fieldError('description')" />
 */
import BaseField from './BaseField.vue'
import type { FieldProps } from './fieldProps'

const model = defineModel<string>({ required: true })

defineProps<
  FieldProps & {
    /** The height in lines. Default: 4. */
    rows?: number
  }
>()
</script>

<template>
  <BaseField v-slot="{ control }" :label="label" :hint="hint" :error="error">
    <textarea v-bind="control" v-model="model" :rows="rows ?? 4"></textarea>
  </BaseField>
</template>
