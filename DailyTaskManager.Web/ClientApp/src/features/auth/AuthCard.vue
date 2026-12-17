<script setup lang="ts">
// The frame shared by the login and register pages: a centered card with a title.
// The page fills two "slots": the default one (the form) and the named one "footer" (a link under the card).
defineProps<{ title: string }>()
</script>

<template>
  <section class="auth-card">
    <h1>{{ title }}</h1>
    <slot />
    <footer v-if="$slots.footer" class="footer">
      <slot name="footer" />
    </footer>
  </section>
</template>

<style scoped>
.auth-card {
  max-inline-size: 400px;
  margin-block: 3rem;
  margin-inline: auto;
  padding: 2rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background-soft);
  box-shadow: var(--shadow);
}

h1 {
  margin-block-end: 1.5rem;
  color: var(--color-heading);
  font-size: 1.5rem;
}

.footer {
  margin-block-start: 1.5rem;
  color: var(--color-text-muted);
  font-size: 0.9rem;
  text-align: center;
}

/* :deep() reaches into what the PAGE put in the slots (scoped CSS otherwise stops at this component). */
:deep(.form-error) {
  margin-block-end: 1rem;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius);
  background: color-mix(in srgb, var(--color-danger) 12%, transparent);
  color: var(--color-danger);
}

:deep(.submit) {
  inline-size: 100%;
  padding: 0.6rem;
  border: 0;
  border-radius: var(--radius);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font: inherit;
  cursor: pointer;
}

:deep(.submit:hover:not(:disabled)) {
  background: var(--color-primary-hover);
}

:deep(.submit:disabled) {
  opacity: 0.6;
  cursor: wait;
}
</style>
