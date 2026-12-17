<script setup lang="ts">
/**
 * A text field with its label and its error message. Used with v-model, like a normal <input>:
 *
 *   <BaseInput v-model="email" label="Email" type="email" :error="errors.email" />
 *
 * Phase 37 extends it (more props, slots and the optional concepts chosen there).
 */

// defineModel: the two-way binding of v-model in ONE line. It is a ref:
//   - reading model.value gives what the parent passed (v-model="email" → email's value);
//   - writing model.value = 'x' tells the parent to change ITS variable.
// Without defineModel we would need a "modelValue" prop + an "update:modelValue" event (see the explanation).
const model = defineModel<string>({ required: true })

defineProps<{
  label: string
  /** Any <input> type: text, email, password... */
  type?: string
  /** The message under the field (e.g. from the server's validation errors). */
  error?: string
  autocomplete?: string
  required?: boolean
}>()
</script>

<template>
  <div class="field">
    <label>
      <span class="label">{{ label }}</span>
      <!-- v-model="model" on the real input: typing writes model.value, which updates the parent. -->
      <input
        v-model="model"
        :type="type ?? 'text'"
        :autocomplete="autocomplete"
        :required="required"
        :aria-invalid="error ? 'true' : undefined"
        :class="{ invalid: error }"
      />
    </label>
    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.field {
  margin-block-end: 1rem;
}

.label {
  display: block;
  margin-block-end: 0.25rem;
  color: var(--color-heading);
  font-size: 0.9rem;
}

input {
  inline-size: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
}

input:focus {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

input.invalid {
  border-color: var(--color-danger);
}

.error {
  margin-block-start: 0.25rem;
  color: var(--color-danger);
  font-size: 0.85rem;
}
</style>
