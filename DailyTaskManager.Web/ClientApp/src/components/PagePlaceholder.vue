<script setup lang="ts">
// TEMPORARY: the body of a page that is not built yet. Each page replaces it in its own phase.
defineProps<{
  title: string
  phase: number
}>()
</script>

<template>
  <section class="placeholder">
    <h1>{{ title }}</h1>
    <p>This page is built in phase {{ phase }}.</p>
    <!-- Anything the page puts between <PagePlaceholder> and </PagePlaceholder> appears here instead of slot tag. -->
    <slot />
  </section>
</template>

<style scoped>
.placeholder {
  padding: 2rem;
  border: 1px dashed var(--color-border-hover);
  border-radius: var(--radius);
  background: var(--color-background-soft);
}

h1 {
  color: var(--color-heading);
  font-size: 1.5rem;
  margin-block-end: 0.5rem;
}

p {
  color: var(--color-text-muted);
}
</style>
