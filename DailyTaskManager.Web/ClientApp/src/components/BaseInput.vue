<script setup lang="ts">
import { computed, useId } from 'vue'

/**
 * A text field with its label, an optional hint and its error message. Used with v-model, like a normal <input>:
 *
 *   <BaseInput v-model="email" label="Email" type="email" :error="errors.email" />
 *   <BaseInput v-model="password" label="Password" type="password" hint="At least 8 characters." />
 *
 * Only the props below reach the <input>. Any other attribute (class, style, placeholder...) lands on the outer
 * <div> (Vue's default "attribute inheritance"), so add a prop here when the input needs a new attribute.
 */

// defineModel: the two-way binding of v-model in ONE line. It is a ref:
//   - reading model.value gives what the parent passed (v-model="email" → email's value);
//   - writing model.value = 'x' tells the parent to change ITS variable.
// Without defineModel we would need a "modelValue" prop + an "update:modelValue" event (see the explanation).
const model = defineModel<string>({ required: true })

const props = defineProps<{
  label: string
  /** Any <input> type: text, email, password... */
  type?: string
  /** A help text under the field, always visible (e.g. the password rules). */
  hint?: string
  /** The message under the field (e.g. from the server's validation errors). */
  error?: string
  autocomplete?: string
  required?: boolean
}>()

// useId(): a unique id for THIS copy of the component, e.g. "v-0", "v-1"... Two BaseInputs on one page never
// share an id, and we don't have to invent names. We build the ids of the input, the hint and the error from it.
const id = useId()
const hintId = `${id}-hint`
const errorId = `${id}-error`

// aria-describedby: "these elements describe the field". A screen reader reads the label, then the hint and
// the error, when the user enters the field. Only the ids of the texts that are shown right now.
const describedBy = computed(
  () =>
    [props.hint ? hintId : null, props.error ? errorId : null].filter(Boolean).join(' ') ||
    undefined,
)
</script>

<template>
  <div class="field">
    <!-- for="id" links the label to the input: clicking the label focuses the input. -->
    <label :for="id" class="label">{{ label }}</label>
    <!-- v-model="model" on the real input: typing writes model.value, which updates the parent. -->
    <input
      :id="id"
      v-model="model"
      :type="type ?? 'text'"
      :autocomplete="autocomplete"
      :required="required"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      :class="{ invalid: error }"
    />
    <p v-if="hint" :id="hintId" class="hint">{{ hint }}</p>
    <p v-if="error" :id="errorId" class="error">{{ error }}</p>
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

.hint,
.error {
  margin-block-start: 0.25rem;
  font-size: 0.85rem;
}

.hint {
  color: var(--color-text-muted);
}

.error {
  color: var(--color-danger);
}
</style>
