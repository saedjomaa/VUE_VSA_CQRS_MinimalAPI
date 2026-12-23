<script setup lang="ts">
/**
 * The frame shared by all input components: label, control, hint, error. Pages don't use it directly: they use
 * BaseInput, BaseTextarea or BaseSelect, and each of those puts its own control in the slot:
 *
 *   <BaseField :label="label" :hint="hint" :error="error" v-slot="{ control }">
 *     <textarea v-bind="control" v-model="model"></textarea>
 *   </BaseField>
 */
import { computed, useId } from 'vue'
import type { FieldProps } from './fieldProps'

const props = defineProps<FieldProps>()

// useId(): a unique id for THIS copy of the component, e.g. "v-0", "v-1"... Two fields on one page never
// share an id, and we don't have to invent names. We build the ids of the hint and the error from it.
const id = useId()
const hintId = `${id}-hint`
const errorId = `${id}-error`

// The attributes the control needs. The slot GIVES them to the input component (a scoped slot, like the row in
// DataTable), and v-bind="control" puts them all on the <input>/<textarea>/<select> at once.
const control = computed(() => ({
  id,
  'aria-invalid': props.error ? ('true' as const) : undefined,
  // "These elements describe the field": a screen reader reads the hint and the error after the label.
  // Only the ids of the texts that are shown right now.
  'aria-describedby':
    [props.hint ? hintId : null, props.error ? errorId : null].filter(Boolean).join(' ') ||
    undefined,
}))
</script>

<template>
  <div class="field">
    <!-- for="id" links the label to the control: clicking the label focuses it. -->
    <label :for="id">{{ label }}</label>
    <slot :control="control" />
    <p v-if="hint" :id="hintId" class="hint">{{ hint }}</p>
    <p v-if="error" :id="errorId" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.field {
  margin-block-end: 1rem;
}

label {
  display: block;
  margin-block-end: 0.25rem;
  color: var(--color-heading);
  font-size: 0.9rem;
}

/* :slotted() styles what was put in the slot (scoped CSS otherwise doesn't touch it). So every control gets the
   same look from this one place. */
:slotted(input),
:slotted(textarea),
:slotted(select) {
  display: block;
  inline-size: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
}

:slotted(textarea) {
  resize: vertical;
}

:slotted(input[type='color']) {
  inline-size: 4rem;
  block-size: 2.25rem;
  padding: 0.2rem;
  cursor: pointer;
}

:slotted(:focus) {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

:slotted([aria-invalid='true']) {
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
