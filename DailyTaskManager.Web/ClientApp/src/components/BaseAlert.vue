<script setup lang="ts">
/**
 * A red message box for an error. The message is the default slot:
 *
 *   <BaseAlert v-if="error" dismissible @close="error = null">{{ error.title }}</BaseAlert>
 *
 * With "dismissible" it shows a ✕ button. The alert can't hide ITSELF: the parent decides whether it is shown
 * (its v-if), so the alert only TELLS the parent "the user wants me closed", with the "close" event.
 */
defineProps<{
  dismissible?: boolean
}>()

// defineEmits: the list of events this component can send to its parent, with their arguments.
// "close: []" = an event named close, with no arguments. The parent listens with @close="...".
const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <div class="alert" role="alert">
    <div class="message"><slot /></div>
    <button
      v-if="dismissible"
      type="button"
      class="close"
      aria-label="Close"
      @click="emit('close')"
    >
      ✕
    </button>
  </div>
</template>

<style scoped>
.alert {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  margin-block-end: 1rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius);
  background: color-mix(in srgb, var(--color-danger) 12%, transparent);
  color: var(--color-danger);
}

.message {
  flex: 1;
}

.close {
  padding: 0 0.25rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: 1.5;
  cursor: pointer;
}
</style>
