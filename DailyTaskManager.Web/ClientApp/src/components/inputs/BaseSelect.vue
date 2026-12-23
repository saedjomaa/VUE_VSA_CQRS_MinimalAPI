<!--
  A drop-down list:

    <BaseSelect v-model="form.priority" label="Priority" :options="priorities" />

  Generic like DataTable: T is the type of one option (TaskPriority = 'Low' | 'Medium' | 'High'), so the v-model
  must have the same type as the options.
-->
<script setup lang="ts" generic="T extends string">
import BaseField from './BaseField.vue'
import type { FieldProps } from './fieldProps'

const model = defineModel<T>({ required: true })

defineProps<
  FieldProps & {
    /** The values to choose from; each one is also its text. */
    options: T[]
  }
>()
</script>

<template>
  <BaseField v-slot="{ control }" :label="label" :hint="hint" :error="error">
    <select v-bind="control" v-model="model">
      <option v-for="option in options" :key="option" :value="option">{{ option }}</option>
    </select>
  </BaseField>
</template>
