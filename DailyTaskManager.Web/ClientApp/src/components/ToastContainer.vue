<script setup lang="ts">
/**
 * Shows the toasts of the toast plugin (src/plugins/toast.ts). Used ONCE, in App.vue.
 */
import { useToast } from '@/plugins/toast'

const toast = useToast()
</script>

<template>
  <!-- TransitionGroup: like a <div> around the list (tag="div"), but Vue adds CSS classes to each item while it
       comes in or goes out, named after name="toast": toast-enter-from, toast-leave-to, toast-move, ...
       The animations themselves are written below in CSS.
       aria-live="polite": screen readers read a new toast aloud, after what they are reading now. -->
  <TransitionGroup name="toast" tag="div" class="toasts" aria-live="polite">
    <!-- :key is REQUIRED in a TransitionGroup: it is how Vue knows which toast is new and which one left. -->
    <div v-for="item in toast.items" :key="item.id" class="toast" :class="item.type">
      <span class="message">{{ item.message }}</span>
      <button type="button" class="close" aria-label="Close" @click="toast.dismiss(item.id)">
        ✕
      </button>
    </div>
  </TransitionGroup>
</template>

<style scoped>
.toasts {
  position: fixed;
  /* Logical properties: the bottom corner at the END of the line (bottom-right in English). */
  inset-block-end: 1rem;
  inset-inline-end: 1rem;
  z-index: 200; /* above the modal background (100) */
  inline-size: min(360px, calc(100vw - 2rem));
  /* A plain block (not flex): a leaving toast with position: absolute (below) then stays where it was. */
}

.toast {
  display: flex;
  margin-block-start: 0.5rem;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-border);
  border-inline-start: 4px solid var(--color-primary);
  border-radius: var(--radius);
  background: var(--color-background-soft);
  box-shadow: var(--shadow);
}

.toast.success {
  border-inline-start-color: var(--color-success);
}

.toast.error {
  border-inline-start-color: var(--color-danger);
}

.message {
  flex: 1;
}

.close {
  padding: 0 0.25rem;
  border: 0;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  cursor: pointer;
}

/* ---------- The TransitionGroup classes ---------- */

/* While coming in and going out: animate opacity and position over 0.3 s. */
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.3s ease,
    translate 0.3s ease;
}

/* The state BEFORE coming in and AFTER going out: invisible and a little lower. */
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  translate: 0 1rem;
}

/* A toast that is leaving no longer takes space, so the others can already slide to their new places... */
.toast-leave-active {
  position: absolute;
  inline-size: 100%;
}

/* ...and toast-move makes that slide smooth instead of a jump. */
.toast-move {
  transition: transform 0.3s ease;
}
</style>
