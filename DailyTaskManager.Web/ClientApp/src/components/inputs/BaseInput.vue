<script setup lang="ts">
/**
 * A one-line field: text, email, password, date, color... Used with v-model, like a normal <input>:
 *
 *   <BaseInput v-model="email" label="Email" type="email" :error="errors.email" />
 *   <BaseInput v-model="password" label="Password" type="password" hint="At least 8 characters." />
 *
 * Only the props below reach the <input>. Any other attribute (class, style, placeholder...) lands on the outer
 * <div> (Vue's default "attribute inheritance"), so add a prop here when the input needs a new attribute.
 */
import BaseField from './BaseField.vue'
import type { FieldProps } from './fieldProps'

// defineModel: the two-way binding of v-model in ONE line. It is a ref:
//   - reading model.value gives what the parent passed (v-model="email" → email's value);
//   - writing model.value = 'x' tells the parent to change ITS variable.
// Without defineModel we would need a "modelValue" prop + an "update:modelValue" event (see the explanation).
const model = defineModel<string>({ required: true })

// "FieldProps & { ... }": label, hint and error (shared by all inputs) plus this component's own props.
defineProps<
  FieldProps & {
    /** Any one-line <input> type. Default: text. */
    type?: string
    autocomplete?: string
    required?: boolean
  }
>()
</script>

<template>
  <BaseField v-slot="{ control }" :label="label" :hint="hint" :error="error">
    <!-- v-model="model" on the real input: typing writes model.value, which updates the parent. -->
    <input
      v-bind="control"
      v-model="model"
      :type="type ?? 'text'"
      :autocomplete="autocomplete"
      :required="required"
    />
  </BaseField>
</template>
